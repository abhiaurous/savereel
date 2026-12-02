import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedAdmin, getClientIp, logAuditEvent } from "@/lib/auth";
import { resolveDataDir } from "@/lib/db";
import path from "path";
import fs from "fs";
import crypto from "crypto";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const user = await getAuthenticatedAdmin(req);
  if (!user) return NextResponse.json({ detail: "Authentication required" }, { status: 401 });

  const newKey = crypto.randomBytes(16).toString("hex");
  const keyFile = path.join(resolveDataDir(), "indexnow_key.txt");
  fs.mkdirSync(path.dirname(keyFile), { recursive: true });
  fs.writeFileSync(keyFile, newKey, "utf-8");

  await logAuditEvent(
    getClientIp(req),
    user.username,
    "indexnow_key_generated",
    `New key: ${newKey.slice(0, 8)}...`
  );
  return NextResponse.json({ status: "ok", indexnow_key: newKey });
}
