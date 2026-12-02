import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedAdmin } from "@/lib/auth";
import { getDb } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const user = await getAuthenticatedAdmin(req);
  if (!user) return NextResponse.json({ detail: "Authentication required" }, { status: 401 });

  const db = await getDb();
  const overlays = await db.all("SELECT * FROM overlay_settings ORDER BY id ASC");

  return NextResponse.json(
    overlays.map((o) => ({
      ...o,
      is_enabled: !!o.is_enabled,
      close_delay_sec: Math.min(5, o.close_delay_sec || 0),
    }))
  );
}
