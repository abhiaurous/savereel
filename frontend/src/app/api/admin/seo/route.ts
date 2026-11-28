import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedAdmin, logAuditEvent } from "@/lib/auth";
import { getDb } from "@/lib/db";

export async function GET(req: NextRequest) {
  const user = await getAuthenticatedAdmin(req);
  if (!user) return NextResponse.json({ detail: "Authentication required" }, { status: 401 });

  const db = await getDb();
  const seo = await db.get("SELECT * FROM seo_settings WHERE id = 1");

  return NextResponse.json(seo || {
    site_name: "SaveReel.pro",
    title_template: "%s | SaveReel.pro",
    default_og_image: "/brand/og-image.png",
    canonical_domain: "https://savereel.pro",
    robots_txt: "User-agent: *\nAllow: /\nDisallow: /admin/\nDisallow: /api/admin/\n\nSitemap: https://savereel.pro/sitemap.xml",
  });
}

export async function PUT(req: NextRequest) {
  const user = await getAuthenticatedAdmin(req);
  if (!user) return NextResponse.json({ detail: "Authentication required" }, { status: 401 });

  const body = await req.json();
  const { site_name, title_template, default_og_image, canonical_domain, robots_txt } = body;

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
      site_name || "SaveReel.pro",
      title_template || "%s | SaveReel.pro",
      default_og_image || "/brand/og-image.png",
      canonical_domain || "https://savereel.pro",
      robots_txt || "",
    ]
  );

  const ip = req.headers.get("x-forwarded-for") || "127.0.0.1";
  await logAuditEvent(ip, user.username, "update_seo", "Updated SEO settings");

  return NextResponse.json({ status: "ok", message: "SEO settings updated successfully" });
}
