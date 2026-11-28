import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";

export async function GET() {
  try {
    const db = await getDb();

    const [seo, tracking, adSlots, overlays] = await Promise.all([
      db.get("SELECT site_name, title_template, default_og_image, canonical_domain FROM seo_settings WHERE id = 1"),
      db.get("SELECT ga4_id, gtm_id, meta_pixel_id, clarity_id, custom_head_script, custom_body_script, cookie_consent_enabled, do_not_track_enabled FROM tracking_settings WHERE id = 1"),
      db.all("SELECT id, name, is_enabled, code_snippet, device_targeting, page_targeting, min_height_px FROM ad_slots WHERE is_enabled = 1"),
      db.all("SELECT id, name, overlay_type, is_enabled, content_html, trigger_type, delay_sec, frequency_cap_hours, device_targeting, page_targeting, close_delay_sec FROM overlay_settings WHERE is_enabled = 1"),
    ]);

    return NextResponse.json({
      site: seo || {
        site_name: "SaveReel.pro",
        title_template: "%s | SaveReel.pro",
        default_og_image: "/brand/og-image.png",
        canonical_domain: "https://savereel.pro",
      },
      tracking: tracking || {
        cookie_consent_enabled: true,
        do_not_track_enabled: true,
      },
      ad_slots: adSlots || [],
      overlays: overlays || [],
    });
  } catch (error: any) {
    console.error("Public config error:", error);
    return NextResponse.json(
      { detail: "Failed to load public site configuration" },
      { status: 500 }
    );
  }
}
