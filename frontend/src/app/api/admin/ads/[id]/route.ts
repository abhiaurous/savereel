import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedAdmin, getClientIp, logAuditEvent } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { invalidatePublicConfigCache } from "@/lib/publicConfig";

export const dynamic = "force-dynamic";

export async function PUT(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const user = await getAuthenticatedAdmin(req);
  if (!user) return NextResponse.json({ detail: "Authentication required" }, { status: 401 });

  const slotId = params.id;
  const db = await getDb();
  const existing = await db.get("SELECT id FROM ad_slots WHERE id = ?", [slotId]);
  if (!existing) {
    return NextResponse.json({ detail: `Ad slot '${slotId}' not found.` }, { status: 404 });
  }

  const body = await req.json();
  await db.run(
    `UPDATE ad_slots
     SET name = ?, is_enabled = ?, code_snippet = ?, device_targeting = ?, page_targeting = ?, min_height_px = ?
     WHERE id = ?`,
    [
      body.name,
      body.is_enabled ? 1 : 0,
      body.code_snippet || "",
      body.device_targeting || "all",
      body.page_targeting || "all",
      Math.max(50, Number(body.min_height_px) || 90),
      slotId,
    ]
  );

  invalidatePublicConfigCache();
  await logAuditEvent(
    getClientIp(req),
    user.username,
    "update_ad_slot",
    `Updated Ad Slot '${slotId}'`
  );
  return NextResponse.json({
    status: "ok",
    message: `Ad Slot '${slotId}' updated successfully`,
  });
}
