import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedAdmin, getClientIp, logAuditEvent } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { invalidatePublicConfigCache } from "@/lib/publicConfig";

export const dynamic = "force-dynamic";

export async function PUT(req: NextRequest) {
  const user = await getAuthenticatedAdmin(req);
  if (!user) return NextResponse.json({ detail: "Authentication required" }, { status: 401 });

  const body = await req.json();
  const enabled = !!body?.all_enabled;

  const db = await getDb();
  await db.run("UPDATE ad_slots SET is_enabled = ?", [enabled ? 1 : 0]);
  invalidatePublicConfigCache();

  const msg = enabled ? "Enabled all ads" : "Disabled all ads";
  await logAuditEvent(getClientIp(req), user.username, "master_toggle_ads", msg);
  return NextResponse.json({ status: "ok", message: msg });
}
