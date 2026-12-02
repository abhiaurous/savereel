import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedAdmin, getClientIp, logAuditEvent } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { invalidatePublicConfigCache } from "@/lib/publicConfig";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const user = await getAuthenticatedAdmin(req);
  if (!user) return NextResponse.json({ detail: "Authentication required" }, { status: 401 });

  const items = await req.json();
  if (!Array.isArray(items)) {
    return NextResponse.json({ detail: "Expected array of {id, sort_order}" }, { status: 400 });
  }

  const db = await getDb();
  for (const item of items) {
    await db.run("UPDATE faqs SET sort_order = ? WHERE id = ?", [item.sort_order, item.id]);
  }

  invalidatePublicConfigCache();
  await logAuditEvent(
    getClientIp(req),
    user.username,
    "reorder_faqs",
    `Reordered ${items.length} FAQs`
  );
  return NextResponse.json({ status: "ok", message: "FAQs reordered successfully" });
}
