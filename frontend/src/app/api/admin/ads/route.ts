import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedAdmin, logAuditEvent } from "@/lib/auth";
import { getDb } from "@/lib/db";

export async function GET(req: NextRequest) {
  const user = await getAuthenticatedAdmin(req);
  if (!user) return NextResponse.json({ detail: "Authentication required" }, { status: 401 });

  const db = await getDb();
  const ads = await db.all("SELECT * FROM ad_slots ORDER BY id ASC");

  const parsed = ads.map((a) => ({
    ...a,
    is_enabled: !!a.is_enabled,
  }));

  return NextResponse.json(parsed);
}

export async function PUT(req: NextRequest) {
  const user = await getAuthenticatedAdmin(req);
  if (!user) return NextResponse.json({ detail: "Authentication required" }, { status: 401 });

  const body = await req.json();

  const db = await getDb();

  // Check if master toggle
  if ("all_enabled" in body) {
    const isEnabled = body.all_enabled ? 1 : 0;
    await db.run("UPDATE ad_slots SET is_enabled = ?", [isEnabled]);
    const ip = req.headers.get("x-forwarded-for") || "127.0.0.1";
    await logAuditEvent(ip, user.username, "toggle_all_ads", `Set all ads enabled: ${isEnabled}`);
    return NextResponse.json({ status: "ok", message: `All ads ${isEnabled ? "enabled" : "disabled"}` });
  }

  const { id, name, is_enabled, code_snippet, device_targeting, page_targeting, min_height_px } = body;

  if (!id) {
    return NextResponse.json({ detail: "Ad slot id is required" }, { status: 400 });
  }

  await db.run(
    `INSERT INTO ad_slots (id, name, is_enabled, code_snippet, device_targeting, page_targeting, min_height_px)
     VALUES (?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET
       name = excluded.name,
       is_enabled = excluded.is_enabled,
       code_snippet = excluded.code_snippet,
       device_targeting = excluded.device_targeting,
       page_targeting = excluded.page_targeting,
       min_height_px = excluded.min_height_px`,
    [
      id,
      name || id,
      is_enabled ? 1 : 0,
      code_snippet || "",
      device_targeting || "all",
      page_targeting || "all",
      min_height_px || 90,
    ]
  );

  const ip = req.headers.get("x-forwarded-for") || "127.0.0.1";
  await logAuditEvent(ip, user.username, "update_ad_slot", `Updated ad slot: ${id}`);

  return NextResponse.json({ status: "ok", message: `Ad slot '${id}' updated successfully` });
}
