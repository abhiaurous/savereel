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

  const overlayId = params.id;
  const db = await getDb();
  const existing = await db.get("SELECT id FROM overlay_settings WHERE id = ?", [overlayId]);
  if (!existing) {
    return NextResponse.json({ detail: `Overlay '${overlayId}' not found.` }, { status: 404 });
  }

  const body = await req.json();
  const closeDelay = Math.min(5, Math.max(0, Number(body.close_delay_sec) || 0));

  await db.run(
    `UPDATE overlay_settings
     SET name = ?, overlay_type = ?, is_enabled = ?, content_html = ?, trigger_type = ?,
         delay_sec = ?, frequency_cap_hours = ?, device_targeting = ?, page_targeting = ?, close_delay_sec = ?
     WHERE id = ?`,
    [
      body.name,
      body.overlay_type || "modal",
      body.is_enabled ? 1 : 0,
      body.content_html || "",
      body.trigger_type || "delay",
      Number(body.delay_sec) || 0,
      Number(body.frequency_cap_hours) || 24,
      body.device_targeting || "all",
      body.page_targeting || "all",
      closeDelay,
      overlayId,
    ]
  );

  invalidatePublicConfigCache();
  await logAuditEvent(
    getClientIp(req),
    user.username,
    "update_overlay",
    `Updated Overlay '${overlayId}'`
  );
  return NextResponse.json({
    status: "ok",
    message: `Overlay '${overlayId}' updated successfully`,
  });
}
