import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedAdmin } from "@/lib/auth";
import { getDb } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const user = await getAuthenticatedAdmin(req);
  if (!user) return NextResponse.json({ detail: "Authentication required" }, { status: 401 });

  const db = await getDb();
  const [pages, faqs, seo, tracking, ad_slots, overlays] = await Promise.all([
    db.all("SELECT * FROM pages"),
    db.all("SELECT * FROM faqs"),
    db.get("SELECT * FROM seo_settings WHERE id = 1"),
    db.get("SELECT * FROM tracking_settings WHERE id = 1"),
    db.all("SELECT * FROM ad_slots"),
    db.all("SELECT * FROM overlay_settings"),
  ]);

  return NextResponse.json({
    exported_at: new Date().toISOString(),
    exported_by: user.username,
    seo: seo || {},
    tracking: tracking || {},
    ad_slots,
    overlays,
    pages,
    faqs,
  });
}
