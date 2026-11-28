import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedAdmin, COOKIE_NAME, FALLBACK_COOKIE_NAME, logAuditEvent } from "@/lib/auth";

export async function POST(req: NextRequest) {
  const user = await getAuthenticatedAdmin(req);
  const ip = req.headers.get("x-forwarded-for") || req.headers.get("x-real-ip") || "127.0.0.1";

  if (user) {
    await logAuditEvent(ip, user.username, "logout", "Admin logged out");
  }

  const res = NextResponse.json({ status: "ok", message: "Logged out successfully" });
  res.cookies.delete(COOKIE_NAME);
  res.cookies.delete(FALLBACK_COOKIE_NAME);
  return res;
}
