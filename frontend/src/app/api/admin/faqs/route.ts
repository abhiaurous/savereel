import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedAdmin, logAuditEvent } from "@/lib/auth";
import { getDb } from "@/lib/db";

export async function GET(req: NextRequest) {
  const user = await getAuthenticatedAdmin(req);
  if (!user) return NextResponse.json({ detail: "Authentication required" }, { status: 401 });

  const db = await getDb();
  const faqs = await db.all("SELECT * FROM faqs ORDER BY sort_order ASC, id ASC");

  const parsed = faqs.map((f) => ({
    ...f,
    is_global: !!f.is_global,
    is_enabled: !!f.is_enabled,
  }));

  return NextResponse.json(parsed);
}

export async function POST(req: NextRequest) {
  const user = await getAuthenticatedAdmin(req);
  if (!user) return NextResponse.json({ detail: "Authentication required" }, { status: 401 });

  const body = await req.json();
  const { page_slug, question, answer, sort_order = 0, is_global = false, is_enabled = true } = body;

  if (!question || !answer) {
    return NextResponse.json({ detail: "question and answer are required" }, { status: 400 });
  }

  const db = await getDb();
  const result = await db.run(
    `INSERT INTO faqs (page_slug, question, answer, sort_order, is_global, is_enabled, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)`,
    [page_slug || null, question, answer, sort_order, is_global ? 1 : 0, is_enabled ? 1 : 0]
  );

  const ip = req.headers.get("x-forwarded-for") || "127.0.0.1";
  await logAuditEvent(ip, user.username, "create_faq", `Created FAQ #${result.lastID}`);

  return NextResponse.json({ status: "ok", id: result.lastID, message: "FAQ created successfully" });
}

export async function PUT(req: NextRequest) {
  const user = await getAuthenticatedAdmin(req);
  if (!user) return NextResponse.json({ detail: "Authentication required" }, { status: 401 });

  const body = await req.json();
  const { id, page_slug, question, answer, sort_order, is_global, is_enabled } = body;

  if (!id) {
    return NextResponse.json({ detail: "FAQ id is required" }, { status: 400 });
  }

  const db = await getDb();
  await db.run(
    `UPDATE faqs SET
       page_slug = ?,
       question = ?,
       answer = ?,
       sort_order = ?,
       is_global = ?,
       is_enabled = ?,
       updated_at = CURRENT_TIMESTAMP
     WHERE id = ?`,
    [
      page_slug || null,
      question,
      answer,
      sort_order ?? 0,
      is_global ? 1 : 0,
      is_enabled ? 1 : 0,
      id,
    ]
  );

  const ip = req.headers.get("x-forwarded-for") || "127.0.0.1";
  await logAuditEvent(ip, user.username, "update_faq", `Updated FAQ #${id}`);

  return NextResponse.json({ status: "ok", message: "FAQ updated successfully" });
}

export async function DELETE(req: NextRequest) {
  const user = await getAuthenticatedAdmin(req);
  if (!user) return NextResponse.json({ detail: "Authentication required" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");

  if (!id) {
    return NextResponse.json({ detail: "Missing 'id' query parameter" }, { status: 400 });
  }

  const db = await getDb();
  await db.run("DELETE FROM faqs WHERE id = ?", [id]);

  const ip = req.headers.get("x-forwarded-for") || "127.0.0.1";
  await logAuditEvent(ip, user.username, "delete_faq", `Deleted FAQ #${id}`);

  return NextResponse.json({ status: "ok", message: `FAQ #${id} deleted successfully` });
}
