import { NextRequest, NextResponse } from "next/server";
import { DownloaderError, extractVideoInfo } from "@/lib/downloader";
import { getDb, resolveDataDir } from "@/lib/db";
import path from "path";
import fs from "fs";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  let tempCookiePath: string | null = null;

  try {
    let url = "";
    const contentType = req.headers.get("content-type") || "";

    if (contentType.includes("multipart/form-data")) {
      const formData = await req.formData();
      url = String(formData.get("url") || "").trim();
      const file = formData.get("cookies_file");
      if (file && typeof file === "object" && "arrayBuffer" in file) {
        const buffer = Buffer.from(await (file as File).arrayBuffer());
        const cookieDir = path.join(resolveDataDir(), "temp_cookies");
        fs.mkdirSync(cookieDir, { recursive: true });
        tempCookiePath = path.join(cookieDir, `cookies_${Date.now()}.txt`);
        fs.writeFileSync(tempCookiePath, buffer);
      }
    } else {
      const body = await req.json();
      url = String(body?.url || "").trim();
    }

    if (!url) {
      return NextResponse.json(
        { detail: "Please provide a valid video URL." },
        { status: 400 }
      );
    }

    const info = await extractVideoInfo(url, tempCookiePath);

    // Log anonymous page/lookup metric
    try {
      const db = await getDb();
      await db.run(
        "INSERT INTO analytics_events (event_type, platform) VALUES ('page_view', ?)",
        [info.platform]
      );
    } catch {}

    return NextResponse.json(info);
  } catch (error: any) {
    console.error("Info extraction error:", error);
    if (error instanceof DownloaderError) {
      return NextResponse.json(
        {
          detail: error.message,
          code: error.code,
          help_url: error.help_url,
          local_download_url: error.local_download_url,
        },
        { status: error.status }
      );
    }
    return NextResponse.json(
      {
        detail:
          error?.message ||
          "Failed to extract video information. Please verify the URL is public and accessible.",
      },
      { status: 422 }
    );
  } finally {
    if (tempCookiePath && fs.existsSync(tempCookiePath)) {
      try {
        fs.unlinkSync(tempCookiePath);
      } catch {}
    }
  }
}
