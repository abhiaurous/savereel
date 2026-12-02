import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedAdmin } from "@/lib/auth";
import { getDb, resolveDbPath } from "@/lib/db";
import { findExistingYtDlpBinary, findFfmpegBinary } from "@/lib/downloader";
import { execFile } from "child_process";
import { promisify } from "util";
import fs from "fs";

const execFileAsync = promisify(execFile);

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const user = await getAuthenticatedAdmin(req);
  if (!user) {
    return NextResponse.json({ detail: "Authentication required" }, { status: 401 });
  }

  const db = await getDb();

  const [
    eventRows,
    platformRows,
    recentLogs,
    pagesTotalRow,
    pagesActiveRow,
    faqsTotalRow,
    adsActiveRow,
    overlaysActiveRow,
    seoRow,
  ] = await Promise.all([
    db.all(
      "SELECT event_type, COUNT(id) as c FROM analytics_events WHERE timestamp >= datetime('now', '-7 days') GROUP BY event_type"
    ),
    db.all(
      "SELECT platform, COUNT(id) as c FROM analytics_events WHERE timestamp >= datetime('now', '-7 days') AND platform IS NOT NULL GROUP BY platform"
    ),
    db.all("SELECT * FROM audit_log ORDER BY timestamp DESC, id DESC LIMIT 10"),
    db.get("SELECT COUNT(slug) as c FROM pages"),
    db.get("SELECT COUNT(slug) as c FROM pages WHERE is_enabled = 1"),
    db.get("SELECT COUNT(id) as c FROM faqs"),
    db.get("SELECT COUNT(id) as c FROM ad_slots WHERE is_enabled = 1"),
    db.get("SELECT COUNT(id) as c FROM overlay_settings WHERE is_enabled = 1"),
    db.get("SELECT sitemap_last_generated FROM seo_settings WHERE id = 1"),
  ]);

  const eventCounts: Record<string, number> = {};
  for (const r of eventRows) eventCounts[r.event_type] = r.c;

  const platformCounts: Record<string, number> = {};
  for (const r of platformRows) platformCounts[r.platform] = r.c;

  const downloads = eventCounts["download_success"] || 0;
  const errors = eventCounts["download_error"] || 0;
  const totalAttempts = downloads + errors;
  const successRate =
    totalAttempts > 0 ? Math.round((downloads / totalAttempts) * 1000) / 10 : 100.0;

  let ytdlpVersion = "auto-install";
  try {
    const ytdlp = findExistingYtDlpBinary();
    if (ytdlp) {
      const { stdout } = await execFileAsync(ytdlp, ["--version"], { timeout: 5000 });
      ytdlpVersion = stdout.trim();
    }
  } catch {}

  const ffmpegAvailable = !!findFfmpegBinary();

  let dbSizeBytes = 0;
  try {
    const dbPath = resolveDbPath();
    if (fs.existsSync(dbPath)) {
      dbSizeBytes = fs.statSync(dbPath).size;
    }
  } catch {}

  return NextResponse.json({
    metrics_7d: {
      total_page_views: eventCounts["page_view"] || 0,
      download_clicks: eventCounts["download_click"] || 0,
      successful_downloads: downloads,
      failed_downloads: errors,
      success_rate_percent: successRate,
      platform_breakdown: platformCounts,
    },
    system_health: {
      ffmpeg: ffmpegAvailable,
      ytdlp_version: ytdlpVersion,
      database_size_kb: Math.round((dbSizeBytes / 1024) * 10) / 10,
      cookies_configured: !!(process.env.COOKIES_FILE && fs.existsSync(process.env.COOKIES_FILE)),
      last_sitemap_run: seoRow?.sitemap_last_generated || null,
    },
    content_counts: {
      total_pages: pagesTotalRow?.c || 0,
      active_pages: pagesActiveRow?.c || 0,
      total_faqs: faqsTotalRow?.c || 0,
      active_ads: adsActiveRow?.c || 0,
      active_overlays: overlaysActiveRow?.c || 0,
    },
    recent_audit_logs: recentLogs,
  });
}
