import { NextRequest, NextResponse } from "next/server";
import {
  COOKIE_NAME,
  FALLBACK_COOKIE_NAME,
  getAuthenticatedAdmin,
  getClientIp,
  logAuditEvent,
} from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const user = await getAuthenticatedAdmin(req);
  if (user) {
    await logAuditEvent(getClientIp(req), user.username, "logout", "Admin logged out");
  }

  const res = NextResponse.json({ status: "ok", message: "Logged out successfully" });
  res.cookies.delete(COOKIE_NAME);
  res.cookies.delete(FALLBACK_COOKIE_NAME);
  return res;
}
