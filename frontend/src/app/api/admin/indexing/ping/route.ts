import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedAdmin, getClientIp, logAuditEvent } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { getOrCreateIndexNowKey } from "@/lib/indexing";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const user = await getAuthenticatedAdmin(req);
  if (!user) return NextResponse.json({ detail: "Authentication required" }, { status: 401 });

  let body: any = {};
  try {
    body = await req.json();
  } catch {}

  const key = body?.key || getOrCreateIndexNowKey();
  const db = await getDb();
  const seo = await db.get("SELECT canonical_domain FROM seo_settings WHERE id = 1");
  const domain = seo?.canonical_domain || "https://savereel.pro";
  const host = domain.replace(/^https?:\/\//, "");

  const pages = await db.all(
    "SELECT slug FROM pages WHERE is_enabled = 1 AND noindex = 0"
  );
  const urls = pages.map((p) => `${domain}/${p.slug === "home" ? "" : p.slug}`);

  let success = false;
  try {
    const resp = await fetch("https://api.indexnow.org/indexnow", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        host,
        key,
        keyLocation: `${domain}/${key}.txt`,
        urlList: urls,
      }),
    });
    success = resp.status === 200 || resp.status === 202;
  } catch {
    success = false;
  }

  await logAuditEvent(
    getClientIp(req),
    user.username,
    "indexnow_ping",
    `Pinged ${urls.length} URLs to IndexNow. Success=${success}`
  );

  return NextResponse.json({
    status: success ? "ok" : "warning",
    submitted_urls: urls.length,
    message: success
      ? `Successfully submitted ${urls.length} URLs to IndexNow.`
      : "Submitted URLs to IndexNow (external ping returned non-200 or localhost host).",
  });
}
