import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedAdmin, logAuditEvent } from "@/lib/auth";
import { getDb } from "@/lib/db";

export async function GET(req: NextRequest) {
  const user = await getAuthenticatedAdmin(req);
  if (!user) return NextResponse.json({ detail: "Authentication required" }, { status: 401 });

  const db = await getDb();
  const track = await db.get("SELECT * FROM tracking_settings WHERE id = 1");

  return NextResponse.json(track || {
    ga4_id: "",
    gtm_id: "",
    meta_pixel_id: "",
    clarity_id: "",
    custom_head_script: "",
    custom_body_script: "",
    cookie_consent_enabled: true,
    do_not_track_enabled: true,
  });
}

export async function PUT(req: NextRequest) {
  const user = await getAuthenticatedAdmin(req);
  if (!user) return NextResponse.json({ detail: "Authentication required" }, { status: 401 });

  const body = await req.json();
  const { ga4_id, gtm_id, meta_pixel_id, clarity_id, custom_head_script, custom_body_script, cookie_consent_enabled = true, do_not_track_enabled = true } = body;

  const db = await getDb();
  await db.run(
    `INSERT INTO tracking_settings (id, ga4_id, gtm_id, meta_pixel_id, clarity_id, custom_head_script, custom_body_script, cookie_consent_enabled, do_not_track_enabled)
     VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET
       ga4_id = excluded.ga4_id,
       gtm_id = excluded.gtm_id,
       meta_pixel_id = excluded.meta_pixel_id,
       clarity_id = excluded.clarity_id,
       custom_head_script = excluded.custom_head_script,
       custom_body_script = excluded.custom_body_script,
       cookie_consent_enabled = excluded.cookie_consent_enabled,
       do_not_track_enabled = excluded.do_not_track_enabled`,
    [
      ga4_id || null,
      gtm_id || null,
      meta_pixel_id || null,
      clarity_id || null,
      custom_head_script || null,
      custom_body_script || null,
      cookie_consent_enabled ? 1 : 0,
      do_not_track_enabled ? 1 : 0,
    ]
  );

  const ip = req.headers.get("x-forwarded-for") || "127.0.0.1";
  await logAuditEvent(ip, user.username, "update_tracking", "Updated tracking & analytics settings");

  return NextResponse.json({ status: "ok", message: "Tracking settings updated successfully" });
}
