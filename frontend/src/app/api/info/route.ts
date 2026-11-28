import { NextRequest, NextResponse } from "next/server";
import { extractVideoInfo } from "@/lib/downloader";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const url = body?.url?.trim();

    if (!url) {
      return NextResponse.json(
        { detail: "Please provide a valid video URL." },
        { status: 400 }
      );
    }

    try {
      new URL(url);
    } catch {
      return NextResponse.json(
        { detail: "The provided string is not a valid HTTP/HTTPS URL." },
        { status: 400 }
      );
    }

    const info = await extractVideoInfo(url);
    return NextResponse.json(info);
  } catch (error: any) {
    console.error("Info extraction error:", error);
    return NextResponse.json(
      {
        detail: error.message || "Failed to extract video information. Please verify the URL is public and accessible.",
      },
      { status: 422 }
    );
  }
}
