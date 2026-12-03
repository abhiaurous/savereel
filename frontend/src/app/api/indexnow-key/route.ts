import { NextRequest, NextResponse } from "next/server";
import { getOrCreateIndexNowKey } from "@/lib/indexing";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const requestedKey = searchParams.get("key")?.trim();
  const activeKey = getOrCreateIndexNowKey();

  if (requestedKey && requestedKey !== activeKey) {
    return new NextResponse("Not Found", { status: 404 });
  }

  return new NextResponse(activeKey, {
    status: 200,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}
