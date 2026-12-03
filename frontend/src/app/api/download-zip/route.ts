import { NextRequest, NextResponse } from "next/server";
import {
  buildContentDisposition,
  downloadZipArchive,
  resolveEphemeralCookies,
} from "@/lib/downloader";
import { resolveDataDir } from "@/lib/db";
import path from "path";
import fs from "fs";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const url = searchParams.get("url")?.trim();
  const heightParam = searchParams.get("height");
  const cookiesToken = searchParams.get("cookies_token");

  if (!url) {
    return NextResponse.json({ detail: "Missing 'url' query parameter" }, { status: 400 });
  }

  const height = heightParam ? parseInt(heightParam, 10) : null;
  const cookieDir = path.join(resolveDataDir(), "temp_cookies");
  const cookiePath = resolveEphemeralCookies(cookiesToken, cookieDir);
  const taskDir = path.join(
    resolveDataDir(),
    "temp_downloads",
    `zip_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`
  );

  try {
    const { zipPath, zipFilename } = await downloadZipArchive({
      url,
      height: isNaN(height as number) ? null : height,
      outputDirectory: taskDir,
      cookiePath,
    });

    const stat = fs.statSync(zipPath);
    const fileStream = fs.createReadStream(zipPath);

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
    headers.set("Content-Disposition", buildContentDisposition(zipFilename));
    headers.set("Content-Type", "application/zip");
    headers.set("Content-Length", String(stat.size));
    headers.set("Access-Control-Expose-Headers", "Content-Disposition");

    return new Response(webStream, { headers });
  } catch (err: any) {
    console.error("ZIP download error:", err);
    try {
      fs.rmSync(taskDir, { recursive: true, force: true });
    } catch {}
    return NextResponse.json(
      { detail: err?.message || "Failed to bundle ZIP archive." },
      { status: 500 }
    );
  }
}
