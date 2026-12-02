import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedAdmin, getClientIp, logAuditEvent } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { invalidatePublicConfigCache } from "@/lib/publicConfig";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const user = await getAuthenticatedAdmin(req);
  if (!user) return NextResponse.json({ detail: "Authentication required" }, { status: 401 });

  const db = await getDb();
  const seo = await db.get("SELECT * FROM seo_settings WHERE id = 1");
  return NextResponse.json(
    seo || {
      site_name: "SaveReel.pro",
      title_template: "%s | SaveReel.pro",
      default_og_image: "/brand/og-image.png",
      canonical_domain: "https://savereel.pro",
      robots_txt: "User-agent: *\nAllow: /\nDisallow: /admin/\nDisallow: /api/admin/",
      sitemap_last_generated: null,
    }
  );
}

export async function PUT(req: NextRequest) {
  const user = await getAuthenticatedAdmin(req);
  if (!user) return NextResponse.json({ detail: "Authentication required" }, { status: 401 });

  const body = await req.json();
  const db = await getDb();

  await db.run(
    `INSERT INTO seo_settings (id, site_name, title_template, default_og_image, canonical_domain, robots_txt)
     VALUES (1, ?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET
       site_name = excluded.site_name,
       title_template = excluded.title_template,
       default_og_image = excluded.default_og_image,
       canonical_domain = excluded.canonical_domain,
       robots_txt = excluded.robots_txt`,
    [
      body.site_name || "SaveReel.pro",
      body.title_template || "%s | SaveReel.pro",
      body.default_og_image || "/brand/og-image.png",
      String(body.canonical_domain || "https://savereel.pro").replace(/\/+$/, ""),
      body.robots_txt || "",
    ]
  );

  invalidatePublicConfigCache();
  await logAuditEvent(
    getClientIp(req),
    user.username,
    "update_seo",
    "Updated global SEO settings and robots.txt"
  );
  return NextResponse.json({ status: "ok", message: "SEO settings updated successfully" });
}
