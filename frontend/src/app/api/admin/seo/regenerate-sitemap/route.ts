import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedAdmin, getClientIp, logAuditEvent } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { invalidatePublicConfigCache } from "@/lib/publicConfig";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const user = await getAuthenticatedAdmin(req);
  if (!user) return NextResponse.json({ detail: "Authentication required" }, { status: 401 });

  const db = await getDb();
  const nowIso = new Date().toISOString();
  await db.run("UPDATE seo_settings SET sitemap_last_generated = ? WHERE id = 1", [nowIso]);

  const row = await db.get(
    "SELECT COUNT(slug) as c FROM pages WHERE is_enabled = 1 AND noindex = 0"
  );
  const count = row?.c || 0;

  invalidatePublicConfigCache();
  await logAuditEvent(
    getClientIp(req),
    user.username,
    "regenerate_sitemap",
    `Regenerated sitemap (${count} URLs)`
  );

  return NextResponse.json({
    status: "ok",
    message: "Sitemap successfully refreshed",
    urls_included: count,
    sitemap_last_generated: nowIso,
  });
}
