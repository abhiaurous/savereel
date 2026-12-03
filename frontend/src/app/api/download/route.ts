import { NextRequest, NextResponse } from "next/server";
import {
  buildContentDisposition,
  detectPlatform,
  downloadMediaFile,
  extractVideoInfo,
  resolveEphemeralCookies,
  sanitizeFilename,
} from "@/lib/downloader";
import { getDb, resolveDataDir } from "@/lib/db";
import path from "path";
import fs from "fs";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const url = searchParams.get("url")?.trim();
  const formatId = searchParams.get("format_id");
  const heightParam = searchParams.get("height");
  const mediaType = (searchParams.get("type") || searchParams.get("kind") || "video").toLowerCase();
  const audioFormat = searchParams.get("audio_format") || "mp3";
  const titleParam = searchParams.get("title");
  const cookiesToken = searchParams.get("cookies_token");

  if (!url) {
    return NextResponse.json({ detail: "Missing 'url' query parameter" }, { status: 400 });
  }

  const height = heightParam ? parseInt(heightParam, 10) : null;
  const isAudio = mediaType === "audio";
  const platform = detectPlatform(url);
  const cookieDir = path.join(resolveDataDir(), "temp_cookies");
  const cookiePath = resolveEphemeralCookies(cookiesToken, cookieDir);

  const taskDir = path.join(
    resolveDataDir(),
    "temp_downloads",
    `dl_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`
  );

  try {
    try {
      const db = await getDb();
      await db.run(
        "INSERT INTO analytics_events (event_type, platform) VALUES ('download_click', ?)",
        [platform]
      );
    } catch {}

    let resolvedTitle = titleParam;
    if (!resolvedTitle) {
      try {
        const info = await extractVideoInfo(url, cookiePath);
        resolvedTitle = info.title;
      } catch {
        resolvedTitle = "SaveReel_Media";
      }
    }

    const safeTitle = sanitizeFilename(resolvedTitle || "SaveReel_Media");
    const { filePath, filename, mimeType } = await downloadMediaFile({
      url,
      height: isNaN(height as number) ? null : height,
      formatSelector: formatId,
      outputDirectory: taskDir,
      audioOnly: isAudio,
      audioFormat,
      outputFilename: safeTitle,
      cookiePath,
    });

    if (!fs.existsSync(filePath)) {
      return NextResponse.json(
        { detail: "Processed file was not found on server." },
        { status: 500 }
      );
    }

    try {
      const db = await getDb();
      await db.run(
        "INSERT INTO analytics_events (event_type, platform) VALUES ('download_success', ?)",
        [platform]
      );
    } catch {}

    const stat = fs.statSync(filePath);
    const fileStream = fs.createReadStream(filePath);

    const webStream = new ReadableStream({
      start(controller) {
        fileStream.on("data", (chunk) => controller.enqueue(chunk));
        fileStream.on("end", () => {
          controller.close();
          setTimeout(() => {
            try {
              fs.rmSync(taskDir, { recursive: true, force: true });
            } catch {}
          }, 5000);
        });
        fileStream.on("error", (err) => {
          controller.error(err);
          try {
            fs.rmSync(taskDir, { recursive: true, force: true });
          } catch {}
        });
      },
      cancel() {
        fileStream.destroy();
        setTimeout(() => {
          try {
            fs.rmSync(taskDir, { recursive: true, force: true });
          } catch {}
        }, 2000);
      },
    });

    const headers = new Headers();
    headers.set("Content-Disposition", buildContentDisposition(filename));
    headers.set("Content-Type", mimeType);
    headers.set("Content-Length", String(stat.size));
    headers.set("Access-Control-Expose-Headers", "Content-Disposition");

    return new Response(webStream, { headers });
  } catch (err: any) {
    console.error("Download processing error:", err);
    try {
      fs.rmSync(taskDir, { recursive: true, force: true });
    } catch {}
    try {
      const db = await getDb();
      await db.run(
        "INSERT INTO analytics_events (event_type, platform, error_code) VALUES ('download_error', ?, '500')",
        [platform]
      );
    } catch {}
    return NextResponse.json(
      { detail: err?.message || "Failed to download and process media file." },
      { status: 500 }
    );
  }
}
