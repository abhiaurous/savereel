import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedAdmin, logAuditEvent } from "@/lib/auth";
import { getDb } from "@/lib/db";

export async function GET(req: NextRequest) {
  const user = await getAuthenticatedAdmin(req);
  if (!user) return NextResponse.json({ detail: "Authentication required" }, { status: 401 });

  const db = await getDb();
  const overlays = await db.all("SELECT * FROM overlay_settings ORDER BY id ASC");

  const parsed = overlays.map((o) => ({
    ...o,
    is_enabled: !!o.is_enabled,
  }));

  return NextResponse.json(parsed);
}

export async function PUT(req: NextRequest) {
  const user = await getAuthenticatedAdmin(req);
  if (!user) return NextResponse.json({ detail: "Authentication required" }, { status: 401 });

  const body = await req.json();
  const { id, name, overlay_type, is_enabled, content_html, trigger_type, delay_sec, frequency_cap_hours, device_targeting, page_targeting, close_delay_sec } = body;

  if (!id) {
    return NextResponse.json({ detail: "Overlay id is required" }, { status: 400 });
  }

  const db = await getDb();
  await db.run(
    `INSERT INTO overlay_settings (id, name, overlay_type, is_enabled, content_html, trigger_type, delay_sec, frequency_cap_hours, device_targeting, page_targeting, close_delay_sec)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET
       name = excluded.name,
       overlay_type = excluded.overlay_type,
       is_enabled = excluded.is_enabled,
       content_html = excluded.content_html,
       trigger_type = excluded.trigger_type,
       delay_sec = excluded.delay_sec,
       frequency_cap_hours = excluded.frequency_cap_hours,
       device_targeting = excluded.device_targeting,
       page_targeting = excluded.page_targeting,
       close_delay_sec = excluded.close_delay_sec`,
    [
      id,
      name || id,
      overlay_type || "modal",
      is_enabled ? 1 : 0,
      content_html || "",
      trigger_type || "delay",
      delay_sec ?? 3,
      frequency_cap_hours ?? 24,
      device_targeting || "all",
      page_targeting || "all",
      close_delay_sec ?? 0,
    ]
  );

  const ip = req.headers.get("x-forwarded-for") || "127.0.0.1";
  await logAuditEvent(ip, user.username, "update_overlay", `Updated overlay: ${id}`);

  return NextResponse.json({ status: "ok", message: `Overlay '${id}' updated successfully` });
}
