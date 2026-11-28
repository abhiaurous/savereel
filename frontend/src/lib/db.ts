import path from "path";
import fs from "fs";
import { open, Database } from "sqlite";
import sqlite3 from "sqlite3";
import bcrypt from "bcryptjs";

let dbInstance: Database | null = null;

export async function getDb(): Promise<Database> {
  if (dbInstance) {
    return dbInstance;
  }

  // Look for savereel.db in multiple common locations
  const possiblePaths = [
    process.env.DATABASE_PATH,
    path.join(process.cwd(), "data", "savereel.db"),
    path.join(process.cwd(), "frontend", "data", "savereel.db"),
    path.join(process.cwd(), "..", "backend", "data", "savereel.db"),
  ].filter(Boolean) as string[];

  let dbPath = possiblePaths.find((p) => fs.existsSync(p));

  if (!dbPath) {
    // If not found, use default ./data/savereel.db and ensure folder exists
    const defaultDataDir = path.join(process.cwd(), "data");
    if (!fs.existsSync(defaultDataDir)) {
      fs.mkdirSync(defaultDataDir, { recursive: true });
    }
    dbPath = path.join(defaultDataDir, "savereel.db");
  }

  dbInstance = await open({
    filename: dbPath,
    driver: sqlite3.Database,
  });

  // Enable WAL mode for better concurrency and performance
  await dbInstance.run("PRAGMA journal_mode = WAL;");
  await dbInstance.run("PRAGMA foreign_keys = ON;");

  // Ensure tables and seed data exist
  await initializeTables(dbInstance);

  return dbInstance;
}

async function initializeTables(db: Database) {
  await db.exec(`
    CREATE TABLE IF NOT EXISTS admin_users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      is_active INTEGER NOT NULL DEFAULT 1,
      failed_login_attempts INTEGER NOT NULL DEFAULT 0,
      locked_until DATETIME NULL,
      created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      last_login DATETIME NULL
    );

    CREATE TABLE IF NOT EXISTS pages (
      slug TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      meta_description TEXT NOT NULL,
      h1 TEXT NOT NULL,
      intro TEXT NOT NULL,
      howto_steps TEXT NOT NULL DEFAULT '[]',
      features TEXT NOT NULL DEFAULT '[]',
      is_enabled INTEGER NOT NULL DEFAULT 1,
      noindex INTEGER NOT NULL DEFAULT 0,
      canonical_url TEXT NULL,
      created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS faqs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      page_slug TEXT NULL,
      question TEXT NOT NULL,
      answer TEXT NOT NULL,
      sort_order INTEGER NOT NULL DEFAULT 0,
      is_global INTEGER NOT NULL DEFAULT 0,
      is_enabled INTEGER NOT NULL DEFAULT 1,
      created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY(page_slug) REFERENCES pages(slug) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS seo_settings (
      id INTEGER PRIMARY KEY DEFAULT 1,
      site_name TEXT NOT NULL DEFAULT 'SaveReel.pro',
      title_template TEXT NOT NULL DEFAULT '%s | SaveReel.pro',
      default_og_image TEXT NOT NULL DEFAULT '/brand/og-image.png',
      canonical_domain TEXT NOT NULL DEFAULT 'https://savereel.pro',
      robots_txt TEXT NOT NULL DEFAULT 'User-agent: *\\nAllow: /\\nDisallow: /admin/\\nDisallow: /api/admin/\\n\\nSitemap: https://savereel.pro/sitemap.xml',
      sitemap_last_generated DATETIME NULL
    );

    CREATE TABLE IF NOT EXISTS tracking_settings (
      id INTEGER PRIMARY KEY DEFAULT 1,
      ga4_id TEXT NULL,
      gtm_id TEXT NULL,
      meta_pixel_id TEXT NULL,
      clarity_id TEXT NULL,
      custom_head_script TEXT NULL,
      custom_body_script TEXT NULL,
      cookie_consent_enabled INTEGER NOT NULL DEFAULT 1,
      do_not_track_enabled INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS ad_slots (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      is_enabled INTEGER NOT NULL DEFAULT 0,
      code_snippet TEXT NOT NULL DEFAULT '',
      device_targeting TEXT NOT NULL DEFAULT 'all',
      page_targeting TEXT NOT NULL DEFAULT 'all',
      min_height_px INTEGER NOT NULL DEFAULT 90
    );

    CREATE TABLE IF NOT EXISTS overlay_settings (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      overlay_type TEXT NOT NULL DEFAULT 'modal',
      is_enabled INTEGER NOT NULL DEFAULT 0,
      content_html TEXT NOT NULL DEFAULT '',
      trigger_type TEXT NOT NULL DEFAULT 'delay',
      delay_sec INTEGER NOT NULL DEFAULT 3,
      frequency_cap_hours INTEGER NOT NULL DEFAULT 24,
      device_targeting TEXT NOT NULL DEFAULT 'all',
      page_targeting TEXT NOT NULL DEFAULT 'all',
      close_delay_sec INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS audit_log (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      timestamp DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      ip TEXT NOT NULL,
      user TEXT NOT NULL,
      action TEXT NOT NULL,
      details TEXT NOT NULL DEFAULT ''
    );

    CREATE TABLE IF NOT EXISTS analytics_events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      timestamp DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      event_type TEXT NOT NULL,
      platform TEXT NULL,
      error_code TEXT NULL,
      page_slug TEXT NULL
    );
  `);

  // Seed default admin if missing
  const admin = await db.get("SELECT id FROM admin_users WHERE username = 'admin'");
  if (!admin) {
    const defaultHash = bcrypt.hashSync("AdminPass123!", 10);
    await db.run(
      "INSERT INTO admin_users (username, password_hash, is_active) VALUES (?, ?, 1)",
      ["admin", defaultHash]
    );
  }

  // Seed default SEO settings if missing
  const seo = await db.get("SELECT id FROM seo_settings WHERE id = 1");
  if (!seo) {
    await db.run(
      "INSERT INTO seo_settings (id, site_name, title_template, default_og_image, canonical_domain) VALUES (1, 'SaveReel.pro', '%s | SaveReel.pro', '/brand/og-image.png', 'https://savereel.pro')"
    );
  }

  // Seed default tracking settings if missing
  const tracking = await db.get("SELECT id FROM tracking_settings WHERE id = 1");
  if (!tracking) {
    await db.run(
      "INSERT INTO tracking_settings (id, cookie_consent_enabled, do_not_track_enabled) VALUES (1, 1, 1)"
    );
  }

  // Seed default ad slots if missing
  const adCount = await db.get("SELECT COUNT(*) as c FROM ad_slots");
  if (!adCount || adCount.c === 0) {
    const defaultSlots = [
      ["header", "Header Leaderboard", 0, "", "all", "all", 90],
      ["below_input", "Below Input Row", 0, "", "all", "all", 250],
      ["above_formats", "Above Quality Formats", 0, "", "all", "all", 100],
      ["footer", "Footer Banner", 0, "", "all", "all", 90],
      ["sidebar", "Sidebar Sticky", 0, "", "desktop", "all", 600],
    ];
    for (const slot of defaultSlots) {
      await db.run(
        "INSERT OR IGNORE INTO ad_slots (id, name, is_enabled, code_snippet, device_targeting, page_targeting, min_height_px) VALUES (?, ?, ?, ?, ?, ?, ?)",
        slot
      );
    }
  }

  // Seed default overlays if missing
  const overlayCount = await db.get("SELECT COUNT(*) as c FROM overlay_settings");
  if (!overlayCount || overlayCount.c === 0) {
    const defaultOverlays = [
      ["exit_intent", "Exit Intent Modal", "exit_intent", 0, "", "exit_intent", 0, 72, "desktop", "all", 0],
      ["sticky_bar", "Sticky Bottom Announcement", "sticky_bar", 0, "", "immediate", 0, 24, "all", "all", 0],
      ["newsletter_modal", "Newsletter Signup Modal", "modal", 0, "", "delay", 5, 48, "all", "all", 0],
    ];
    for (const o of defaultOverlays) {
      await db.run(
        "INSERT OR IGNORE INTO overlay_settings (id, name, overlay_type, is_enabled, content_html, trigger_type, delay_sec, frequency_cap_hours, device_targeting, page_targeting, close_delay_sec) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
        o
      );
    }
  }
}
