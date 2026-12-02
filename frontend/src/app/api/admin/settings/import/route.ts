import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedAdmin, getClientIp, logAuditEvent } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { invalidatePublicConfigCache } from "@/lib/publicConfig";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const user = await getAuthenticatedAdmin(req);
  if (!user) return NextResponse.json({ detail: "Authentication required" }, { status: 401 });

  const payload = await req.json();
  const db = await getDb();

  if (payload.seo) {
    const s = payload.seo;
    await db.run(
      `UPDATE seo_settings SET site_name = COALESCE(?, site_name), title_template = COALESCE(?, title_template),
       canonical_domain = COALESCE(?, canonical_domain), robots_txt = COALESCE(?, robots_txt) WHERE id = 1`,
      [s.site_name, s.title_template, s.canonical_domain, s.robots_txt]
    );
  }

  if (payload.tracking) {
    const t = payload.tracking;
    await db.run(
      `UPDATE tracking_settings SET ga4_id = ?, gtm_id = ?, meta_pixel_id = ?, clarity_id = ?,
       custom_head_script = ?, custom_body_script = ? WHERE id = 1`,
      [t.ga4_id || null, t.gtm_id || null, t.meta_pixel_id || null, t.clarity_id || null, t.custom_head_script || null, t.custom_body_script || null]
    );
  }

  invalidatePublicConfigCache();
  await logAuditEvent(
    getClientIp(req),
    user.username,
    "import_settings",
    "Imported settings from JSON payload"
  );
  return NextResponse.json({ status: "ok", message: "Settings imported successfully" });
}
