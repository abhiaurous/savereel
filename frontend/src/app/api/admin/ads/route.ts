import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedAdmin } from "@/lib/auth";
import { getDb } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const user = await getAuthenticatedAdmin(req);
  if (!user) return NextResponse.json({ detail: "Authentication required" }, { status: 401 });

  const db = await getDb();
  const slots = await db.all("SELECT * FROM ad_slots ORDER BY id ASC");
  const anyEnabled = slots.some((s) => !!s.is_enabled);

  return NextResponse.json({
    master_switch: anyEnabled,
    slots: slots.map((s) => ({
      id: s.id,
      name: s.name,
      is_enabled: !!s.is_enabled,
      code_snippet: s.code_snippet,
      device_targeting: s.device_targeting,
      page_targeting: s.page_targeting,
      min_height_px: s.min_height_px,
    })),
  });
}
