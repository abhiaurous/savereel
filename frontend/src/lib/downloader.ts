import { execFile, spawn } from "child_process";
import path from "path";
import fs from "fs";
import { promisify } from "util";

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
  original_url: string;
  formats: MediaFormatOption[];
}

export function findYtDlpBinary(): string {
  if (process.env.YTDLP_PATH && fs.existsSync(process.env.YTDLP_PATH)) {
    return process.env.YTDLP_PATH;
  }

  const possiblePaths = [
    "yt-dlp",
    path.join(process.cwd(), "bin", process.platform === "win32" ? "yt-dlp.exe" : "yt-dlp"),
    path.join(process.cwd(), "..", "backend", "venv", process.platform === "win32" ? "Scripts/yt-dlp.exe" : "bin/yt-dlp"),
    path.join(process.env.HOME || "", "bin", "yt-dlp"),
  ];

  for (const p of possiblePaths) {
    if (p === "yt-dlp" || fs.existsSync(p)) {
      return p;
    }
  }

  return "yt-dlp";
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
  return name.replace(/[/\\?%*:|"<>]/g, "_").trim().substring(0, 100);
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

  // Sort descending by height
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

  // Fallback if no specific heights found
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

  // Audio Tab: MP3 192kbps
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

  // Audio Tab: M4A original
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

export async function extractVideoInfo(url: string): Promise<VideoInfoResponse> {
  const binary = findYtDlpBinary();

  const args = [
    "--dump-json",
    "--no-playlist",
    "--no-warnings",
    "--socket-timeout", "30",
    url,
  ];

  try {
    const { stdout } = await execFileAsync(binary, args, { maxBuffer: 50 * 1024 * 1024 });
    const rawInfo = JSON.parse(stdout);

    const platform = detectPlatform(url);
    const duration = rawInfo.duration || 0;
    const formats = cleanAndDedupeFormats(rawInfo);

    return {
      title: rawInfo.title || "Video",
      thumbnail: rawInfo.thumbnail || "",
      duration,
      duration_formatted: formatDuration(duration),
      uploader: rawInfo.uploader || rawInfo.channel || "Unknown Creator",
      platform,
      original_url: url,
      formats,
    };
  } catch (err: any) {
    const msg = err.stderr || err.message || "Failed to extract video information";
    throw new Error(msg);
  }
}

export async function downloadMediaFile(options: {
  url: string;
  formatSelector: string;
  outputDirectory: string;
  audioOnly?: boolean;
  audioFormat?: string;
  outputFilename?: string;
}): Promise<{ filePath: string; filename: string }> {
  const binary = findYtDlpBinary();
  const { url, formatSelector, outputDirectory, audioOnly, audioFormat = "mp3" } = options;

  if (!fs.existsSync(outputDirectory)) {
    fs.mkdirSync(outputDirectory, { recursive: true });
  }

  const baseName = options.outputFilename || `savereel_${Date.now()}`;
  const template = path.join(outputDirectory, `${baseName}.%(ext)s`);

  const args: string[] = [
    "--no-playlist",
    "--no-warnings",
    "-o", template,
  ];

  if (audioOnly) {
    args.push("-x", "--audio-format", audioFormat);
  } else {
    args.push("-f", formatSelector, "--merge-output-format", "mp4");
  }

  args.push(url);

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

      // Find downloaded file matching baseName
      const files = fs.readdirSync(outputDirectory);
      const matched = files.find((f) => f.startsWith(baseName));

      if (!matched) {
        return reject(new Error("Downloaded file could not be located on disk."));
      }

      const filePath = path.join(outputDirectory, matched);
      resolve({ filePath, filename: matched });
    });

    proc.on("error", (err) => {
      reject(err);
    });
  });
}
