import { execFile, execFileSync, spawn } from "child_process";
import path from "path";
import fs from "fs";
import https from "https";
import crypto from "crypto";
import { promisify } from "util";
import JSZip from "jszip";

const execFileAsync = promisify(execFile);

export interface MediaFormatOption {
  format_id: string;
  raw_format_id: string;
  height: number | null;
  label: string;
  resolution: string;
  ext: string;
  type: "video" | "audio";
  filesize: number | null;
  filesize_formatted: string;
  fps: number | null;
  audio_format?: string;
}

export interface VideoInfoResponse {
  title: string;
  thumbnail: string;
  duration: number;
  duration_formatted: string;
  uploader: string;
  platform: string;
  url: string;
  original_url: string;
  cookies_token?: string;
  formats: MediaFormatOption[];
}

export class DownloaderError extends Error {
  code?: string;
  help_url?: string;
  local_download_url?: string;
  status: number;

  constructor(
    message: string,
    options?: {
      status?: number;
      code?: string;
      help_url?: string;
      local_download_url?: string;
    }
  ) {
    super(message);
    this.status = options?.status || 422;
    this.code = options?.code;
    this.help_url = options?.help_url;
    this.local_download_url = options?.local_download_url;
  }
}

let ytDlpDownloadPromise: Promise<string> | null = null;

function canRunBinary(cmd: string, args: string[] = ["--version"]): boolean {
  try {
    execFileSync(cmd, args, { stdio: "ignore", timeout: 5000 });
    return true;
  } catch {
    return false;
  }
}

export function findFfmpegBinary(): string | null {
  if (process.env.FFMPEG_PATH && fs.existsSync(process.env.FFMPEG_PATH)) {
    return process.env.FFMPEG_PATH;
  }

  try {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const staticPath = require("ffmpeg-static");
    if (typeof staticPath === "string" && fs.existsSync(staticPath)) {
      return staticPath;
    }
  } catch {
    // fallback below
  }

  const binName = process.platform === "win32" ? "ffmpeg.exe" : "ffmpeg";
  const cwd = process.cwd();
  const candidates = [
    path.join(cwd, "node_modules", "ffmpeg-static", binName),
    path.join(cwd, "frontend", "node_modules", "ffmpeg-static", binName),
    path.join(cwd, "bin", binName),
    path.join(cwd, "frontend", "bin", binName),
    path.join(process.env.HOME || "", "bin", binName),
  ];

  for (const p of candidates) {
    if (p && fs.existsSync(p)) {
      return p;
    }
  }

  if (canRunBinary("ffmpeg", ["-version"])) {
    return "ffmpeg";
  }

  return null;
}

export function findExistingYtDlpBinary(): string | null {
  if (process.env.YTDLP_PATH && fs.existsSync(process.env.YTDLP_PATH)) {
    return process.env.YTDLP_PATH;
  }

  const binName = process.platform === "win32" ? "yt-dlp.exe" : "yt-dlp";
  const cwd = process.cwd();
  const fileCandidates = [
    path.join(cwd, "bin", binName),
    path.join(cwd, "frontend", "bin", binName),
    path.join(process.env.HOME || "", "bin", binName),
    path.join(cwd, "..", "backend", "venv", process.platform === "win32" ? "Scripts" : "bin", binName),
    path.join(cwd, "backend", "venv", process.platform === "win32" ? "Scripts" : "bin", binName),
  ];

  for (const p of fileCandidates) {
    if (p && fs.existsSync(p)) {
      return p;
    }
  }

  if (canRunBinary("yt-dlp", ["--version"])) {
    return "yt-dlp";
  }

  return null;
}

function downloadBinaryFile(url: string, dest: string, redirects = 0): Promise<string> {
  return new Promise((resolve, reject) => {
    if (redirects > 5) return reject(new Error("Too many redirects while downloading yt-dlp"));
    https
      .get(url, { headers: { "User-Agent": "SaveReel-Runtime" } }, (res) => {
        if (
          res.statusCode &&
          res.statusCode >= 300 &&
          res.statusCode < 400 &&
          res.headers.location
        ) {
          res.resume();
          return resolve(downloadBinaryFile(res.headers.location, dest, redirects + 1));
        }
        if (res.statusCode !== 200) {
          res.resume();
          return reject(new Error(`Failed to download yt-dlp (HTTP ${res.statusCode})`));
        }
        const file = fs.createWriteStream(dest);
        res.pipe(file);
        file.on("finish", () => file.close(() => resolve(dest)));
        file.on("error", (err) => {
          try {
            fs.unlinkSync(dest);
          } catch {}
          reject(err);
        });
      })
      .on("error", reject);
  });
}

export async function ensureYtDlpBinary(): Promise<string> {
  const existing = findExistingYtDlpBinary();
  if (existing) return existing;

  if (ytDlpDownloadPromise) {
    return ytDlpDownloadPromise;
  }

  ytDlpDownloadPromise = (async () => {
    const cwd = process.cwd();
    const isRoot = fs.existsSync(path.join(cwd, "frontend", "package.json"));
    const binDir = isRoot ? path.join(cwd, "frontend", "bin") : path.join(cwd, "bin");
    fs.mkdirSync(binDir, { recursive: true });

    const isWin = process.platform === "win32";
    const isMac = process.platform === "darwin";
    const binName = isWin ? "yt-dlp.exe" : "yt-dlp";
    const destPath = path.join(binDir, binName);

    let releaseFile = "yt-dlp_linux";
    if (isWin) releaseFile = "yt-dlp.exe";
    else if (isMac) releaseFile = "yt-dlp_macos";

    const downloadUrl = `https://github.com/yt-dlp/yt-dlp/releases/latest/download/${releaseFile}`;
    await downloadBinaryFile(downloadUrl, destPath);
    if (!isWin) {
      fs.chmodSync(destPath, 0o755);
    }
    return destPath;
  })();

  try {
    return await ytDlpDownloadPromise;
  } catch (err) {
    ytDlpDownloadPromise = null;
    throw err;
  }
}

export function validateUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new DownloaderError("The provided string is not a valid HTTP/HTTPS URL.", {
      status: 400,
    });
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new DownloaderError("Only HTTP and HTTPS URLs are supported.", { status: 400 });
  }

  const host = parsed.hostname.toLowerCase();
  if (
    host === "localhost" ||
    host === "127.0.0.1" ||
    host === "::1" ||
    host.startsWith("10.") ||
    host.startsWith("192.168.") ||
    host === "169.254.169.254"
  ) {
    throw new DownloaderError("Private or local network URLs are not allowed.", { status: 400 });
  }

  return trimmed;
}

export function formatBytes(bytes: number | null | undefined): string {
  if (!bytes || bytes <= 0) return "Unknown size";
  const units = ["B", "KB", "MB", "GB", "TB"];
  let size = bytes;
  let unitIndex = 0;
  while (size >= 1024 && unitIndex < units.length - 1) {
    size /= 1024;
    unitIndex++;
  }
  return `${size.toFixed(1)} ${units[unitIndex]}`;
}

export function formatDuration(seconds: number | null | undefined): string {
  if (!seconds || seconds <= 0) return "0:00";
  const sec = Math.floor(seconds);
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  const h = Math.floor(m / 60);
  const remM = m % 60;
  if (h > 0) {
    return `${h}:${remM.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
  }
  return `${m}:${s.toString().padStart(2, "0")}`;
}

export function detectPlatform(url: string): string {
  const u = url.toLowerCase();
  if (u.includes("youtube.com") || u.includes("youtu.be")) return "youtube";
  if (u.includes("instagram.com")) return "instagram";
  if (u.includes("tiktok.com")) return "tiktok";
  if (u.includes("pinterest.com") || u.includes("pin.it")) return "pinterest";
  if (u.includes("twitter.com") || u.includes("x.com")) return "twitter";
  if (u.includes("facebook.com") || u.includes("fb.watch")) return "facebook";
  return "general";
}

export function sanitizeFilename(name: string): string {
  const cleaned = name
    .replace(/[/\\?%*:|"<>]/g, "_")
    .replace(/\s+/g, " ")
    .trim()
    .substring(0, 100);
  return cleaned || "SaveReel_Media";
}

export function buildContentDisposition(filename: string): string {
  const asciiFallback =
    filename
      .replace(/[^\x20-\x7E]/g, "_")
      .replace(/["\\]/g, "_")
      .trim() || "SaveReel_Media";
  return `attachment; filename="${asciiFallback}"; filename*=UTF-8''${encodeURIComponent(filename)}`;
}

const COOKIE_TTL_MS = 30 * 60 * 1000;

export function cleanupExpiredCookies(cookieDir: string): void {
  try {
    if (!fs.existsSync(cookieDir)) return;
    const now = Date.now();
    for (const file of fs.readdirSync(cookieDir)) {
      const fullPath = path.join(cookieDir, file);
      try {
        const stat = fs.statSync(fullPath);
        if (now - stat.mtimeMs > COOKIE_TTL_MS) {
          fs.unlinkSync(fullPath);
        }
      } catch {}
    }
  } catch {}
}

export function saveEphemeralCookies(content: Buffer, cookieDir: string): string {
  cleanupExpiredCookies(cookieDir);
  fs.mkdirSync(cookieDir, { recursive: true });
  const token = crypto.randomBytes(16).toString("hex");
  const cookiePath = path.join(cookieDir, `${token}.txt`);
  fs.writeFileSync(cookiePath, content);
  return token;
}

export function resolveEphemeralCookies(
  token: string | null | undefined,
  cookieDir: string
): string | null {
  if (!token || !/^[a-f0-9]{24,64}$/.test(token)) return null;
  const cookiePath = path.join(cookieDir, `${token}.txt`);
  if (!fs.existsSync(cookiePath)) return null;
  try {
    const stat = fs.statSync(cookiePath);
    if (Date.now() - stat.mtimeMs > COOKIE_TTL_MS) {
      fs.unlinkSync(cookiePath);
      return null;
    }
    return cookiePath;
  } catch {
    return null;
  }
}

export function cleanAndDedupeFormats(rawInfo: any): MediaFormatOption[] {
  const rawFormats = rawInfo.formats || [];
  const cleaned: MediaFormatOption[] = [];

  const heightLabels: Record<number, string> = {
    2160: "MP4 2160p (4K)",
    1440: "MP4 1440p (2K)",
    1080: "MP4 1080p",
    720: "MP4 720p",
    480: "MP4 480p",
    360: "MP4 360p",
    240: "MP4 240p",
    144: "MP4 144p",
  };

  const bestByHeight = new Map<number, any>();
  let bestAudioSize: number | null = null;

  for (const f of rawFormats) {
    const vcodec = f.vcodec || "none";
    const acodec = f.acodec || "none";
    if (vcodec === "none" && acodec !== "none") {
      const size = f.filesize || f.filesize_approx;
      if (size && (!bestAudioSize || size > bestAudioSize)) {
        bestAudioSize = Number(size);
      }
    }
  }

  for (const f of rawFormats) {
    const vcodec = f.vcodec || "none";
    if (vcodec === "none") continue;

    const height = Number(f.height);
    if (!height || isNaN(height)) continue;

    const tbr = f.tbr || 0;
    const ext = (f.ext || "").toLowerCase();

    const existing = bestByHeight.get(height);
    if (!existing) {
      bestByHeight.set(height, f);
    } else {
      const existingExt = (existing.ext || "").toLowerCase();
      const existingTbr = existing.tbr || 0;
      const scoreF = (ext === "mp4" ? 10 : 0) + tbr;
      const scoreExisting = (existingExt === "mp4" ? 10 : 0) + existingTbr;
      if (scoreF > scoreExisting) {
        bestByHeight.set(height, f);
      }
    }
  }

  const sortedHeights = Array.from(bestByHeight.keys()).sort((a, b) => b - a);

  for (const h of sortedHeights) {
    const f = bestByHeight.get(h);
    const label = heightLabels[h] || `MP4 ${h}p`;
    let totalSize = f.filesize || f.filesize_approx || null;
    const hasAudio = (f.acodec || "none") !== "none";

    if (totalSize && !hasAudio && bestAudioSize) {
      totalSize = Number(totalSize) + bestAudioSize;
    }

    cleaned.push({
      format_id: `bestvideo[height<=${h}]+bestaudio/best[height<=${h}]`,
      raw_format_id: String(f.format_id),
      height: h,
      label,
      resolution: `${h}p`,
      ext: "mp4",
      type: "video",
      filesize: totalSize ? Number(totalSize) : null,
      filesize_formatted: formatBytes(totalSize),
      fps: f.fps || null,
    });
  }

  if (cleaned.length === 0) {
    const fallbackSize = rawInfo.filesize || rawInfo.filesize_approx || null;
    cleaned.push({
      format_id: "bestvideo+bestaudio/best",
      raw_format_id: "best",
      height: null,
      label: "MP4 Best Quality",
      resolution: "Auto",
      ext: "mp4",
      type: "video",
      filesize: fallbackSize ? Number(fallbackSize) : null,
      filesize_formatted: formatBytes(fallbackSize),
      fps: null,
    });
  }

  cleaned.push({
    format_id: "bestaudio/best",
    raw_format_id: "bestaudio",
    audio_format: "mp3",
    height: null,
    label: "MP3 192kbps",
    resolution: "192 kbps",
    ext: "mp3",
    type: "audio",
    filesize: bestAudioSize,
    filesize_formatted: formatBytes(bestAudioSize),
    fps: null,
  });

  cleaned.push({
    format_id: "bestaudio[ext=m4a]/bestaudio/best",
    raw_format_id: "bestaudio",
    audio_format: "m4a",
    height: null,
    label: "M4A original",
    resolution: "Original",
    ext: "m4a",
    type: "audio",
    filesize: bestAudioSize,
    filesize_formatted: formatBytes(bestAudioSize),
    fps: null,
  });

  return cleaned;
}

export async function extractVideoInfo(
  url: string,
  cookiePath?: string | null
): Promise<VideoInfoResponse> {
  const safeUrl = validateUrl(url);
  const binary = await ensureYtDlpBinary();

  const args = [
    "--dump-json",
    "--no-playlist",
    "--no-warnings",
    "--socket-timeout",
    "30",
  ];

  if (cookiePath && fs.existsSync(cookiePath)) {
    args.push("--cookies", cookiePath);
  } else if (process.env.COOKIES_FILE && fs.existsSync(process.env.COOKIES_FILE)) {
    args.push("--cookies", process.env.COOKIES_FILE);
  }

  if (process.env.PROXY_URL) {
    args.push("--proxy", process.env.PROXY_URL);
  }

  args.push(safeUrl);

  try {
    const { stdout } = await execFileAsync(binary, args, { maxBuffer: 50 * 1024 * 1024 });
    const rawInfo = JSON.parse(stdout);

    const platform = detectPlatform(safeUrl);
    const duration = rawInfo.duration || 0;
    const formats = cleanAndDedupeFormats(rawInfo);

    return {
      title: rawInfo.title || "Video",
      thumbnail: rawInfo.thumbnail || "",
      duration,
      duration_formatted: formatDuration(duration),
      uploader: rawInfo.uploader || rawInfo.channel || "Unknown Creator",
      platform,
      url: safeUrl,
      original_url: safeUrl,
      formats,
    };
  } catch (err: any) {
    const msg = String(err.stderr || err.message || "Failed to extract video information");
    const lower = msg.toLowerCase();

    if (
      lower.includes("sign in") ||
      lower.includes("login") ||
      lower.includes("cookies") ||
      lower.includes("confirm you’re not a bot") ||
      lower.includes("confirm you're not a bot") ||
      lower.includes("private video")
    ) {
      throw new DownloaderError(
        "This video requires login cookies or bot verification on this server. Upload a cookies.txt file or use Local CLI Download.",
        {
          status: 403,
          code: "login_required",
          help_url: "/how-to-export-cookies",
          local_download_url: "/local-download",
        }
      );
    }

    throw new DownloaderError(msg, { status: 422 });
  }
}

export async function downloadMediaFile(options: {
  url: string;
  height?: number | null;
  formatSelector?: string | null;
  outputDirectory: string;
  audioOnly?: boolean;
  audioFormat?: string;
  outputFilename?: string;
  cookiePath?: string | null;
}): Promise<{ filePath: string; filename: string; mimeType: string }> {
  const safeUrl = validateUrl(options.url);
  const binary = await ensureYtDlpBinary();
  const ffmpegPath = findFfmpegBinary();

  const {
    height,
    formatSelector,
    outputDirectory,
    audioOnly = false,
    audioFormat = "mp3",
    cookiePath,
  } = options;

  if (!fs.existsSync(outputDirectory)) {
    fs.mkdirSync(outputDirectory, { recursive: true });
  }

  const tempBaseName = `savereel_dl_${Date.now()}`;
  const displayBaseName = sanitizeFilename(options.outputFilename || "SaveReel_Media");
  const template = path.join(outputDirectory, `${tempBaseName}.%(ext)s`);

  const args: string[] = ["--no-playlist", "--no-warnings", "-o", template];

  if (ffmpegPath) {
    args.push("--ffmpeg-location", ffmpegPath);
  }

  if (cookiePath && fs.existsSync(cookiePath)) {
    args.push("--cookies", cookiePath);
  } else if (process.env.COOKIES_FILE && fs.existsSync(process.env.COOKIES_FILE)) {
    args.push("--cookies", process.env.COOKIES_FILE);
  }

  if (process.env.PROXY_URL) {
    args.push("--proxy", process.env.PROXY_URL);
  }

  if (audioOnly) {
    const fmt = audioFormat === "m4a" ? "m4a" : "mp3";
    args.push("-x", "--audio-format", fmt, "--audio-quality", "192K");
  } else {
    const selector = height
      ? `bestvideo[height<=${height}]+bestaudio/best[height<=${height}]/best`
      : formatSelector || "bestvideo+bestaudio/best";
    args.push("-f", selector, "--merge-output-format", "mp4");
  }

  args.push(safeUrl);

  return new Promise((resolve, reject) => {
    const proc = spawn(binary, args);

    let stderr = "";
    proc.stderr.on("data", (data) => {
      stderr += data.toString();
    });

    proc.on("close", (code) => {
      if (code !== 0) {
        return reject(new Error(`Download failed with exit code ${code}: ${stderr}`));
      }

      const files = fs.readdirSync(outputDirectory);
      const matched =
        files.find(
          (f) => f.startsWith(tempBaseName) && !f.endsWith(".part") && !f.endsWith(".ytdl")
        ) || files.find((f) => !f.endsWith(".part") && !f.endsWith(".ytdl"));

      if (!matched) {
        return reject(new Error("Downloaded file could not be located on disk."));
      }

      const filePath = path.join(outputDirectory, matched);
      const ext = path.extname(matched).toLowerCase() || (audioOnly ? `.${audioFormat}` : ".mp4");
      let mimeType = "application/octet-stream";
      if (ext === ".mp4") mimeType = "video/mp4";
      else if (ext === ".mp3") mimeType = "audio/mpeg";
      else if (ext === ".m4a") mimeType = "audio/mp4";
      else if (ext === ".webm") mimeType = "video/webm";

      const finalFilename = `${displayBaseName}${ext}`;
      resolve({ filePath, filename: finalFilename, mimeType });
    });

    proc.on("error", (err) => reject(err));
  });
}

export async function downloadZipArchive(options: {
  url: string;
  height?: number | null;
  outputDirectory: string;
  cookiePath?: string | null;
}): Promise<{ zipPath: string; zipFilename: string }> {
  const info = await extractVideoInfo(options.url, options.cookiePath);
  const safeTitle = sanitizeFilename(info.title);

  const videoRes = await downloadMediaFile({
    url: options.url,
    height: options.height,
    outputDirectory: options.outputDirectory,
    audioOnly: false,
    outputFilename: `${safeTitle}_video`,
    cookiePath: options.cookiePath,
  });

  const zip = new JSZip();
  zip.file(videoRes.filename, fs.readFileSync(videoRes.filePath));
  zip.file(
    "info.txt",
    `Title: ${info.title}\nUploader: ${info.uploader}\nPlatform: ${info.platform}\nURL: ${info.original_url}\nDownloaded via SaveReel.pro\n`
  );

  const zipFilename = `${safeTitle}_SaveReel_Bundle.zip`;
  const zipPath = path.join(options.outputDirectory, zipFilename);
  const buffer = await zip.generateAsync({ type: "nodebuffer" });
  fs.writeFileSync(zipPath, buffer);

  return { zipPath, zipFilename };
}
