import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedAdmin, logAuditEvent } from "@/lib/auth";
import { getDb } from "@/lib/db";

export async function GET(req: NextRequest) {
  const user = await getAuthenticatedAdmin(req);
  if (!user) return NextResponse.json({ detail: "Authentication required" }, { status: 401 });

  const db = await getDb();
  const pages = await db.all("SELECT * FROM pages ORDER BY created_at DESC");

  const parsed = pages.map((p) => ({
    ...p,
    howto_steps: typeof p.howto_steps === "string" ? JSON.parse(p.howto_steps || "[]") : p.howto_steps,
    features: typeof p.features === "string" ? JSON.parse(p.features || "[]") : p.features,
    is_enabled: !!p.is_enabled,
    noindex: !!p.noindex,
  }));

  return NextResponse.json(parsed);
}

export async function POST(req: NextRequest) {
  const user = await getAuthenticatedAdmin(req);
  if (!user) return NextResponse.json({ detail: "Authentication required" }, { status: 401 });

  const body = await req.json();
  const { slug, title, meta_description, h1, intro, howto_steps, features, is_enabled = true, noindex = false, canonical_url } = body;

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
      meta_description || "",
      h1 || "",
      intro || "",
      JSON.stringify(howto_steps || []),
      JSON.stringify(features || []),
      is_enabled ? 1 : 0,
      noindex ? 1 : 0,
      canonical_url || null,
    ]
  );

  const ip = req.headers.get("x-forwarded-for") || "127.0.0.1";
  await logAuditEvent(ip, user.username, "update_page", `Updated page: ${slug}`);

  return NextResponse.json({ status: "ok", message: `Page '${slug}' saved successfully` });
}

export async function PUT(req: NextRequest) {
  return POST(req);
}
