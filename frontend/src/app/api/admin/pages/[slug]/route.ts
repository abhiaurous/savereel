import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedAdmin, getClientIp, logAuditEvent } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { invalidatePublicConfigCache } from "@/lib/publicConfig";

export const dynamic = "force-dynamic";

export async function GET(
  req: NextRequest,
  { params }: { params: { slug: string } }
) {
  const user = await getAuthenticatedAdmin(req);
  if (!user) return NextResponse.json({ detail: "Authentication required" }, { status: 401 });

  const db = await getDb();
  const p = await db.get("SELECT * FROM pages WHERE slug = ?", [params.slug]);
  if (!p) {
    return NextResponse.json({ detail: `Page with slug '${params.slug}' not found.` }, { status: 404 });
  }

  const faqs = await db.all(
    "SELECT id, question, answer, sort_order, is_enabled FROM faqs WHERE page_slug = ? ORDER BY sort_order ASC",
    [params.slug]
  );

  return NextResponse.json({
    slug: p.slug,
    title: p.title,
    title_length: (p.title || "").length,
    title_warning: (p.title || "").length > 60,
    meta_description: p.meta_description,
    meta_description_length: (p.meta_description || "").length,
    meta_description_warning: (p.meta_description || "").length > 155,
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
    faqs: faqs.map((f) => ({ ...f, is_enabled: !!f.is_enabled })),
  });
}

export async function PUT(
  req: NextRequest,
  { params }: { params: { slug: string } }
) {
  const user = await getAuthenticatedAdmin(req);
  if (!user) return NextResponse.json({ detail: "Authentication required" }, { status: 401 });

  const db = await getDb();
  const existing = await db.get("SELECT slug FROM pages WHERE slug = ?", [params.slug]);
  if (!existing) {
    return NextResponse.json({ detail: `Page '${params.slug}' not found.` }, { status: 404 });
  }

  const body = await req.json();
  await db.run(
    `UPDATE pages
     SET title = ?, meta_description = ?, h1 = ?, intro = ?, howto_steps = ?, features = ?,
         is_enabled = ?, noindex = ?, canonical_url = ?, updated_at = CURRENT_TIMESTAMP
     WHERE slug = ?`,
    [
      body.title,
      body.meta_description || "",
      body.h1 || "",
      body.intro || "",
      JSON.stringify(body.howto_steps || []),
      JSON.stringify(body.features || []),
      body.is_enabled ? 1 : 0,
      body.noindex ? 1 : 0,
      body.canonical_url || null,
      params.slug,
    ]
  );

  invalidatePublicConfigCache();
  await logAuditEvent(getClientIp(req), user.username, "update_page", `Updated page '${params.slug}'`);
  return NextResponse.json({ status: "ok", message: `Page '${params.slug}' updated successfully` });
}
