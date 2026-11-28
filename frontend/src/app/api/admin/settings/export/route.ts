import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedAdmin } from "@/lib/auth";
import { getDb } from "@/lib/db";

export async function GET(req: NextRequest) {
  const user = await getAuthenticatedAdmin(req);
  if (!user) return NextResponse.json({ detail: "Authentication required" }, { status: 401 });

  const db = await getDb();
  const [pages, faqs, seo, tracking, adSlots, overlays] = await Promise.all([
    db.all("SELECT * FROM pages"),
    db.all("SELECT * FROM faqs"),
    db.get("SELECT * FROM seo_settings WHERE id = 1"),
    db.get("SELECT * FROM tracking_settings WHERE id = 1"),
    db.all("SELECT * FROM ad_slots"),
    db.all("SELECT * FROM overlay_settings"),
  ]);

  const exportPayload = {
    export_version: "1.0",
    generated_at: new Date().toISOString(),
    pages: pages.map((p) => ({
      ...p,
      howto_steps: typeof p.howto_steps === "string" ? JSON.parse(p.howto_steps || "[]") : p.howto_steps,
      features: typeof p.features === "string" ? JSON.parse(p.features || "[]") : p.features,
    })),
    faqs,
    seo,
    tracking,
    ad_slots: adSlots,
    overlay_settings: overlays,
  };

  return NextResponse.json(exportPayload);
}
