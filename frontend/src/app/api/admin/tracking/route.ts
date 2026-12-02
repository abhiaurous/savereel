import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedAdmin, getClientIp, logAuditEvent } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { invalidatePublicConfigCache } from "@/lib/publicConfig";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const user = await getAuthenticatedAdmin(req);
  if (!user) return NextResponse.json({ detail: "Authentication required" }, { status: 401 });

  const db = await getDb();
  const track = await db.get("SELECT * FROM tracking_settings WHERE id = 1");
  const eventRows = await db.all(
    "SELECT event_type, COUNT(id) as c FROM analytics_events WHERE timestamp >= datetime('now', '-30 days') GROUP BY event_type"
  );

  const stats: Record<string, number> = {};
  for (const r of eventRows) stats[r.event_type] = r.c;

  return NextResponse.json({
    settings: track
      ? {
          ga4_id: track.ga4_id,
          gtm_id: track.gtm_id,
          meta_pixel_id: track.meta_pixel_id,
          clarity_id: track.clarity_id,
          custom_head_script: track.custom_head_script,
          custom_body_script: track.custom_body_script,
          cookie_consent_enabled: !!track.cookie_consent_enabled,
          do_not_track_enabled: !!track.do_not_track_enabled,
        }
      : {
          ga4_id: null,
          gtm_id: null,
          meta_pixel_id: null,
          clarity_id: null,
          custom_head_script: null,
          custom_body_script: null,
          cookie_consent_enabled: true,
          do_not_track_enabled: true,
        },
    event_stats_30d: stats,
  });
}

export async function PUT(req: NextRequest) {
  const user = await getAuthenticatedAdmin(req);
  if (!user) return NextResponse.json({ detail: "Authentication required" }, { status: 401 });

  const body = await req.json();
  const db = await getDb();

  await db.run(
    `INSERT INTO tracking_settings (
       id, ga4_id, gtm_id, meta_pixel_id, clarity_id, custom_head_script, custom_body_script,
       cookie_consent_enabled, do_not_track_enabled
     ) VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?)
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
      body.ga4_id || null,
      body.gtm_id || null,
      body.meta_pixel_id || null,
      body.clarity_id || null,
      body.custom_head_script || null,
      body.custom_body_script || null,
      body.cookie_consent_enabled ? 1 : 0,
      body.do_not_track_enabled ? 1 : 0,
    ]
  );

  invalidatePublicConfigCache();
  await logAuditEvent(
    getClientIp(req),
    user.username,
    "update_tracking",
    "Updated tracking IDs and custom scripts"
  );
  return NextResponse.json({ status: "ok", message: "Tracking settings updated successfully" });
}
