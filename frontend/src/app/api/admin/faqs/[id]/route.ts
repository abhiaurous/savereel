import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedAdmin, getClientIp, logAuditEvent } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { invalidatePublicConfigCache } from "@/lib/publicConfig";

export const dynamic = "force-dynamic";

export async function PUT(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const user = await getAuthenticatedAdmin(req);
  if (!user) return NextResponse.json({ detail: "Authentication required" }, { status: 401 });

  const faqId = parseInt(params.id, 10);
  const db = await getDb();
  const existing = await db.get("SELECT id FROM faqs WHERE id = ?", [faqId]);
  if (!existing) {
    return NextResponse.json({ detail: `FAQ #${faqId} not found.` }, { status: 404 });
  }

  const body = await req.json();
  await db.run(
    `UPDATE faqs
     SET page_slug = ?, question = ?, answer = ?, sort_order = ?, is_global = ?, is_enabled = ?, updated_at = CURRENT_TIMESTAMP
     WHERE id = ?`,
    [
      body.page_slug || null,
      body.question,
      body.answer,
      body.sort_order ?? 0,
      body.is_global ? 1 : 0,
      body.is_enabled ? 1 : 0,
      faqId,
    ]
  );

  invalidatePublicConfigCache();
  await logAuditEvent(getClientIp(req), user.username, "update_faq", `Updated FAQ #${faqId}`);
  return NextResponse.json({ status: "ok", message: `FAQ #${faqId} updated successfully` });
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const user = await getAuthenticatedAdmin(req);
  if (!user) return NextResponse.json({ detail: "Authentication required" }, { status: 401 });

  const faqId = parseInt(params.id, 10);
  const db = await getDb();
  const existing = await db.get("SELECT id FROM faqs WHERE id = ?", [faqId]);
  if (!existing) {
    return NextResponse.json({ detail: `FAQ #${faqId} not found.` }, { status: 404 });
  }

  await db.run("DELETE FROM faqs WHERE id = ?", [faqId]);
  invalidatePublicConfigCache();
  await logAuditEvent(getClientIp(req), user.username, "delete_faq", `Deleted FAQ #${faqId}`);
  return NextResponse.json({ status: "ok", message: `FAQ #${faqId} deleted successfully` });
}
