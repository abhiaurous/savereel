import { NextRequest, NextResponse } from "next/server";
import { downloadMediaFile, sanitizeFilename } from "@/lib/downloader";
import path from "path";
import fs from "fs";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const url = searchParams.get("url");
  const formatId = searchParams.get("format_id") || "bestvideo+bestaudio/best";
  const kind = searchParams.get("kind") || "video";
  const audioFormat = searchParams.get("audio_format") || (kind === "audio" ? "mp3" : undefined);
  const titleParam = searchParams.get("title") || "SaveReel_Media";

  if (!url) {
    return NextResponse.json({ detail: "Missing 'url' query parameter" }, { status: 400 });
  }

  const safeTitle = sanitizeFilename(titleParam);
  const tempDir = path.join(process.cwd(), "data", "downloads");

  try {
    const isAudio = kind === "audio" || formatId.includes("bestaudio");
    const { filePath, filename } = await downloadMediaFile({
      url,
      formatSelector: formatId,
      outputDirectory: tempDir,
      audioOnly: isAudio,
      audioFormat: audioFormat || "mp3",
      outputFilename: `${safeTitle}_${Date.now()}`,
    });

    if (!fs.existsSync(filePath)) {
      return NextResponse.json({ detail: "Processed file was not found on server." }, { status: 500 });
    }

    const stat = fs.statSync(filePath);
    const fileStream = fs.createReadStream(filePath);

    // Convert node readstream to web ReadableStream
    const webStream = new ReadableStream({
      start(controller) {
        fileStream.on("data", (chunk) => controller.enqueue(chunk));
        fileStream.on("end", () => {
          controller.close();
          // Clean up file after transfer
          setTimeout(() => {
            try {
              if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
            } catch {}
          }, 10000);
        });
        fileStream.on("error", (err) => controller.error(err));
      },
    });

    const headers = new Headers();
    headers.set("Content-Disposition", `attachment; filename="${encodeURIComponent(filename)}"`);
    headers.set("Content-Type", isAudio ? "audio/mpeg" : "video/mp4");
    headers.set("Content-Length", String(stat.size));

    return new Response(webStream, { headers });
  } catch (err: any) {
    console.error("Download processing error:", err);
    return NextResponse.json(
      { detail: err.message || "Failed to download and process media file." },
      { status: 500 }
    );
  }
}
