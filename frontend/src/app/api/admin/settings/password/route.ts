import { NextRequest, NextResponse } from "next/server";
import {
  getAuthenticatedAdmin,
  getClientIp,
  hashPassword,
  logAuditEvent,
  verifyPassword,
} from "@/lib/auth";
import { getDb } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function PUT(req: NextRequest) {
  const user = await getAuthenticatedAdmin(req);
  if (!user) return NextResponse.json({ detail: "Authentication required" }, { status: 401 });

  const body = await req.json();
  const { current_password, new_password } = body;

  if (!verifyPassword(current_password || "", user.password_hash)) {
    return NextResponse.json({ detail: "Current password does not match." }, { status: 400 });
  }

  if (!new_password || String(new_password).length < 8) {
    return NextResponse.json(
      { detail: "New password must be at least 8 characters long." },
      { status: 400 }
    );
  }

  const db = await getDb();
  const newHash = hashPassword(new_password);
  await db.run("UPDATE admin_users SET password_hash = ? WHERE id = ?", [newHash, user.id]);

  await logAuditEvent(
    getClientIp(req),
    user.username,
    "change_password",
    "Admin password updated successfully"
  );
  return NextResponse.json({ status: "ok", message: "Password changed successfully" });
}
