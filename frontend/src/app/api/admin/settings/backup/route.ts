import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedAdmin } from "@/lib/auth";
import { getDb, resolveDbPath } from "@/lib/db";
import fs from "fs";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const user = await getAuthenticatedAdmin(req);
  if (!user) return NextResponse.json({ detail: "Authentication required" }, { status: 401 });

  await getDb();
  const dbPath = resolveDbPath();
  if (!fs.existsSync(dbPath)) {
    return NextResponse.json({ detail: "Database file not found." }, { status: 404 });
  }

  const buf = fs.readFileSync(dbPath);
  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  return new Response(buf, {
    headers: {
      "Content-Type": "application/octet-stream",
      "Content-Disposition": `attachment; filename="savereel_backup_${stamp}.db"`,
    },
  });
}
