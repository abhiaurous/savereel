import { NextRequest, NextResponse } from "next/server";
import {
  DownloaderError,
  extractVideoInfo,
  resolveEphemeralCookies,
  saveEphemeralCookies,
} from "@/lib/downloader";
import { getDb, resolveDataDir } from "@/lib/db";
import path from "path";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    let url = "";
    let cookiesToken: string | null = null;
    let cookiePath: string | null = null;
    const cookieDir = path.join(resolveDataDir(), "temp_cookies");
    const contentType = req.headers.get("content-type") || "";

    if (contentType.includes("multipart/form-data")) {
      const formData = await req.formData();
      url = String(formData.get("url") || "").trim();
      const file = formData.get("cookies_file");
      const tokenInForm = formData.get("cookies_token");

      if (file && typeof file === "object" && "arrayBuffer" in file) {
        const buffer = Buffer.from(await (file as File).arrayBuffer());
        if (buffer.length > 0) {
          cookiesToken = saveEphemeralCookies(buffer, cookieDir);
          cookiePath = resolveEphemeralCookies(cookiesToken, cookieDir);
        }
      } else if (tokenInForm) {
        cookiesToken = String(tokenInForm).trim();
        cookiePath = resolveEphemeralCookies(cookiesToken, cookieDir);
      }
    } else {
      const body = await req.json();
      url = String(body?.url || "").trim();
      if (body?.cookies_token) {
        cookiesToken = String(body.cookies_token).trim();
        cookiePath = resolveEphemeralCookies(cookiesToken, cookieDir);
      }
    }

    if (!url) {
      return NextResponse.json(
        { detail: "Please provide a valid video URL." },
        { status: 400 }
      );
    }

    const info = await extractVideoInfo(url, cookiePath);
    if (cookiesToken && cookiePath) {
      info.cookies_token = cookiesToken;
    }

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
  }
}
