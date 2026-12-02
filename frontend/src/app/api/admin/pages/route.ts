import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedAdmin, getClientIp, logAuditEvent } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { invalidatePublicConfigCache } from "@/lib/publicConfig";

export const dynamic = "force-dynamic";

function formatPageRow(p: any) {
  const titleLen = (p.title || "").length;
  const descLen = (p.meta_description || "").length;
  return {
    slug: p.slug,
    title: p.title,
    title_length: titleLen,
    title_warning: titleLen > 60,
    meta_description: p.meta_description,
    meta_description_length: descLen,
    meta_description_warning: descLen > 155,
    h1: p.h1,
    intro: p.intro,
    howto_steps:
      typeof p.howto_steps === "string" ? JSON.parse(p.howto_steps || "[]") : p.howto_steps || [],
    features:
      typeof p.features === "string" ? JSON.parse(p.features || "[]") : p.features || [],
    is_enabled: !!p.is_enabled,
    noindex: !!p.noindex,
    canonical_url: p.canonical_url,
    updated_at: p.updated_at,
  };
}

export async function GET(req: NextRequest) {
  const user = await getAuthenticatedAdmin(req);
  if (!user) return NextResponse.json({ detail: "Authentication required" }, { status: 401 });

  const db = await getDb();
  const pages = await db.all("SELECT * FROM pages ORDER BY slug ASC");
  return NextResponse.json(pages.map(formatPageRow));
}

export async function POST(req: NextRequest) {
  const user = await getAuthenticatedAdmin(req);
  if (!user) return NextResponse.json({ detail: "Authentication required" }, { status: 401 });

  const body = await req.json();
  const {
    slug,
    title,
    meta_description = "",
    h1 = "",
    intro = "",
    howto_steps = [],
    features = [],
    is_enabled = true,
    noindex = false,
    canonical_url = null,
  } = body;

  if (!slug || !title) {
    return NextResponse.json({ detail: "slug and title are required" }, { status: 400 });
  }

  const db = await getDb();
  await db.run(
    `INSERT INTO pages (slug, title, meta_description, h1, intro, howto_steps, features, is_enabled, noindex, canonical_url, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
     ON CONFLICT(slug) DO UPDATE SET
       title = excluded.title,
       meta_description = excluded.meta_description,
       h1 = excluded.h1,
       intro = excluded.intro,
       howto_steps = excluded.howto_steps,
       features = excluded.features,
       is_enabled = excluded.is_enabled,
       noindex = excluded.noindex,
       canonical_url = excluded.canonical_url,
       updated_at = CURRENT_TIMESTAMP`,
    [
      slug,
      title,
      meta_description,
      h1,
      intro,
      JSON.stringify(howto_steps),
      JSON.stringify(features),
      is_enabled ? 1 : 0,
      noindex ? 1 : 0,
      canonical_url,
    ]
  );

  invalidatePublicConfigCache();
  await logAuditEvent(getClientIp(req), user.username, "upsert_page", `Saved page '${slug}'`);
  return NextResponse.json({ status: "ok", message: `Page '${slug}' saved successfully` });
}
