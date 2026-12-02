import { NextResponse } from "next/server";
import { getPublicConfigData } from "@/lib/publicConfig";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const data = await getPublicConfigData();
    return NextResponse.json(data);
  } catch (error: any) {
    console.error("Public config error:", error);
    return NextResponse.json(
      { detail: "Failed to load public site configuration" },
      { status: 500 }
    );
  }
}
