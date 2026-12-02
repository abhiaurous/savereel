import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedAdmin, getClientIp, logAuditEvent } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { invalidatePublicConfigCache } from "@/lib/publicConfig";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const user = await getAuthenticatedAdmin(req);
  if (!user) return NextResponse.json({ detail: "Authentication required" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const pageSlug = searchParams.get("page_slug");
  const db = await getDb();

  const faqs = pageSlug
    ? await db.all(
        "SELECT * FROM faqs WHERE page_slug = ? OR is_global = 1 ORDER BY sort_order ASC, id ASC",
        [pageSlug]
      )
    : await db.all("SELECT * FROM faqs ORDER BY sort_order ASC, id ASC");

  return NextResponse.json(
    faqs.map((f) => ({
      ...f,
      is_global: !!f.is_global,
      is_enabled: !!f.is_enabled,
    }))
  );
}

export async function POST(req: NextRequest) {
  const user = await getAuthenticatedAdmin(req);
  if (!user) return NextResponse.json({ detail: "Authentication required" }, { status: 401 });

  const body = await req.json();
  const {
    page_slug = null,
    question,
    answer,
    sort_order = 0,
    is_global = false,
    is_enabled = true,
  } = body;

  if (!question || !answer) {
    return NextResponse.json({ detail: "question and answer are required" }, { status: 400 });
  }

  const db = await getDb();
  const res = await db.run(
    `INSERT INTO faqs (page_slug, question, answer, sort_order, is_global, is_enabled)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [page_slug || null, question, answer, sort_order, is_global ? 1 : 0, is_enabled ? 1 : 0]
  );

  invalidatePublicConfigCache();
  await logAuditEvent(
    getClientIp(req),
    user.username,
    "create_faq",
    `Created FAQ #${res.lastID}: ${String(question).slice(0, 40)}`
  );

  return NextResponse.json({
    status: "ok",
    id: res.lastID,
    message: "FAQ created successfully",
  });
}
