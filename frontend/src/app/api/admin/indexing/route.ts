import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedAdmin } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { getOrCreateIndexNowKey } from "@/lib/indexing";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const user = await getAuthenticatedAdmin(req);
  if (!user) return NextResponse.json({ detail: "Authentication required" }, { status: 401 });

  const key = getOrCreateIndexNowKey();
  const db = await getDb();
  const seo = await db.get("SELECT canonical_domain FROM seo_settings WHERE id = 1");
  const domain = seo?.canonical_domain || "https://savereel.pro";

  return NextResponse.json({
    indexnow_key: key,
    key_location: `${domain}/${key}.txt`,
    canonical_domain: domain,
    search_console_instructions: [
      "1. Open Google Search Console and add your domain as a URL prefix property.",
      "2. Select HTML tag verification method.",
      "3. Paste the verification meta tag in Tracking & Scripts -> Custom Head Script.",
      "4. Submit your dynamic sitemap at /sitemap.xml.",
    ],
  });
}
