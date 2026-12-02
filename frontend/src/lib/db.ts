import path from "path";
import fs from "fs";
import { open, Database } from "sqlite";
import sqlite3 from "sqlite3";
import bcrypt from "bcryptjs";

let dbInstance: Database | null = null;
let dbInitPromise: Promise<Database> | null = null;

export function resolveDataDir(): string {
  if (process.env.DATABASE_PATH) {
    return path.dirname(process.env.DATABASE_PATH);
  }
  const cwd = process.cwd();
  // If started from repo root, store data inside ./frontend/data
  if (fs.existsSync(path.join(cwd, "frontend", "package.json"))) {
    return path.join(cwd, "frontend", "data");
  }
  return path.join(cwd, "data");
}

export function resolveDbPath(): string {
  if (process.env.DATABASE_PATH) {
    return process.env.DATABASE_PATH;
  }

  const cwd = process.cwd();
  const candidates = [
    path.join(cwd, "data", "savereel.db"),
    path.join(cwd, "frontend", "data", "savereel.db"),
    path.join(cwd, "..", "backend", "data", "savereel.db"),
    path.join(cwd, "backend", "data", "savereel.db"),
  ];

  const existing = candidates.find((p) => fs.existsSync(p));
  if (existing) {
    return existing;
  }

  const dataDir = resolveDataDir();
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }
  return path.join(dataDir, "savereel.db");
}

export async function getDb(): Promise<Database> {
  if (dbInstance) {
    return dbInstance;
  }
  if (dbInitPromise) {
    return dbInitPromise;
  }

  dbInitPromise = (async () => {
    const dbPath = resolveDbPath();
    const dir = path.dirname(dbPath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }

    const db = await open({
      filename: dbPath,
      driver: sqlite3.Database,
    });

    await db.run("PRAGMA journal_mode = WAL;");
    await db.run("PRAGMA foreign_keys = ON;");
    await initializeTables(db);

    dbInstance = db;
    return db;
  })();

  try {
    return await dbInitPromise;
  } catch (err) {
    dbInitPromise = null;
    throw err;
  }
}

const PAGES_SEED = [
  {
    slug: "home",
    title: "SaveReel.pro - Free Video & Audio Downloader (MP4 & MP3)",
    meta_description:
      "Fast, free online video downloader for YouTube, Shorts, TikTok, Instagram Reels, Pinterest, Facebook, and X. Save 1080p MP4 or 192kbps MP3.",
    h1: "Universal Online Video & Audio Downloader (MP4 & MP3)",
    intro:
      "Download public videos, clips, and audio tracks in high-definition MP4 or 192kbps MP3. Works seamlessly on iPhone, Android, Windows, and Mac.",
    howto_steps: [
      { title: "Copy Public Link", description: "Copy the video URL from YouTube, TikTok, Instagram, Pinterest, Facebook, or X.", icon: "Link" },
      { title: "Paste URL Above", description: "Paste the link into the search bar. SaveReel detects the platform automatically.", icon: "Clipboard" },
      { title: "Save MP4 or MP3", description: "Select your desired quality (1080p Full HD, 720p, or MP3) and download instantly.", icon: "Download" },
    ],
    features: [
      { title: "Zero Watermarks", description: "Clean video extraction with no injected logos, timestamps, or app watermarks.", icon: "Sparkles" },
      { title: "Merged Audio Guarantee", description: "Full HD 1080p MP4 videos are automatically merged with crystal-clear audio streams.", icon: "Music" },
      { title: "100% Free & Private", description: "No account registration or software required. Your downloads are private and never logged.", icon: "Shield" },
      { title: "Lightning Fast", description: "High-speed backend processes and downloads content within seconds.", icon: "Zap" },
    ],
    canonical_url: "https://savereel.pro/",
    faqs: [
      { question: "Is SaveReel completely free to use?", answer: "Yes, SaveReel is 100% free with no hidden subscriptions, daily limits, or software installation requirements.", is_global: 1 },
      { question: "Do downloaded 1080p videos include audio?", answer: "Yes. SaveReel automatically merges video and audio tracks via server-side ffmpeg processing, ensuring every HD video plays with audio.", is_global: 1 },
      { question: "Can I download videos on iPhone and Android?", answer: "Yes. SaveReel runs directly inside mobile web browsers (Safari, Chrome, Firefox). On iOS, saved files can be sent directly to your Photos camera roll.", is_global: 1 },
      { question: "What platforms does SaveReel support?", answer: "SaveReel supports YouTube (including Shorts), TikTok, Instagram Reels, Pinterest, Facebook, and X (Twitter).", is_global: 1 },
    ],
  },
  {
    slug: "youtube-video-downloader",
    title: "YouTube Video Downloader - Free 1080p MP4 | SaveReel.pro",
    meta_description:
      "Free YouTube Video Downloader. Save YouTube videos in 1080p, 720p Full HD MP4 or extract audio with zero ads or software install.",
    h1: "Download YouTube Videos in Full HD 1080p & MP4",
    intro:
      "Save your favorite YouTube videos, tutorials, and music clips in crisp 1080p Full HD MP4 or high-fidelity 192kbps MP3 audio with sound perfectly synced.",
    howto_steps: [
      { title: "Copy YouTube Link", description: "Copy the video URL from the browser address bar or tap the Share button in the YouTube app.", icon: "Link" },
      { title: "Paste URL", description: "Paste the link into the SaveReel box above and click Download.", icon: "Clipboard" },
      { title: "Choose 1080p or MP3", description: "Select Full HD 1080p MP4 or high-bitrate MP3 audio and start your download immediately.", icon: "Download" },
    ],
    features: [
      { title: "True 1080p & 4K Quality", description: "Downloads the highest resolution available from the original video upload.", icon: "Sparkles" },
      { title: "Synced Audio Included", description: "Guaranteed video and audio synchronization using ffmpeg merger.", icon: "Music" },
      { title: "No Software Required", description: "Runs completely online in your web browser across desktop and mobile.", icon: "Shield" },
      { title: "Unlimited Downloads", description: "No daily caps, bandwidth throttles, or forced waiting timers.", icon: "Zap" },
    ],
    canonical_url: "https://savereel.pro/youtube-video-downloader",
    faqs: [
      { question: "How can I download YouTube videos in 1080p with audio?", answer: "Simply paste the YouTube video link above. SaveReel automatically fetches the 1080p video stream and merges the highest-quality audio track using ffmpeg so your file has perfect sound.", is_global: 0 },
      { question: "Why do some other YouTube downloaders produce silent videos?", answer: "YouTube serves 1080p and higher video resolutions as separate video and audio streams. SaveReel automatically combines both streams.", is_global: 0 },
      { question: "Can I extract only the audio as an MP3?", answer: "Yes. Every YouTube video can be extracted directly as a standalone 192kbps MP3 audio file.", is_global: 0 },
    ],
  },
  {
    slug: "youtube-shorts-downloader",
    title: "YouTube Shorts Downloader - Free HD MP4 | SaveReel.pro",
    meta_description:
      "Download YouTube Shorts in crisp 1080p Full HD MP4. Fast, free, mobile-friendly vertical video saver. No apps or sign-up needed.",
    h1: "YouTube Shorts Downloader - Save Shorts in 1080p",
    intro:
      "Download vertical YouTube Shorts directly to your iPhone or Android gallery in full 1080p HD without watermarks.",
    howto_steps: [
      { title: "Copy Shorts Link", description: "Tap the Share button on any YouTube Short and choose Copy Link.", icon: "Link" },
      { title: "Paste URL", description: "Paste the youtube.com/shorts/... link into the input box.", icon: "Clipboard" },
      { title: "Save to Gallery", description: "Click Download to save the vertical MP4 file directly to your camera roll.", icon: "Download" },
    ],
    features: [
      { title: "Vertical 9:16 Format", description: "Preserves native full-screen vertical resolution for mobile displays.", icon: "Sparkles" },
      { title: "No Watermarks", description: "Save clean video without logos or user handles stamped onto the footage.", icon: "Shield" },
      { title: "Save Audio Only", description: "Extract trending background sounds and voiceovers as MP3 files.", icon: "Music" },
      { title: "Instant Mobile Download", description: "Tap once to download directly into your device's photo gallery.", icon: "Zap" },
    ],
    canonical_url: "https://savereel.pro/youtube-shorts-downloader",
    faqs: [
      { question: "How do I download YouTube Shorts directly to my phone gallery?", answer: "Copy the Short link from the YouTube app, paste it into SaveReel on Safari or Chrome, and tap Download.", is_global: 0 },
      { question: "Will there be a watermark on the downloaded YouTube Short?", answer: "No. SaveReel retrieves the original high-resolution video stream directly from YouTube without adding watermarks.", is_global: 0 },
    ],
  },
  {
    slug: "youtube-to-mp3",
    title: "YouTube to MP3 Converter - Free Audio | SaveReel.pro",
    meta_description:
      "Convert and download YouTube videos to high-quality 192kbps/320kbps MP3 audio. Free, fast conversion with zero spam or software install.",
    h1: "YouTube to MP3 Converter - Extract High-Quality Audio",
    intro:
      "Extract crystal-clear MP3 audio from any YouTube video, concert, podcast, or lecture in seconds with high fidelity.",
    howto_steps: [
      { title: "Copy Video URL", description: "Copy the link of the YouTube video you want to convert to audio.", icon: "Link" },
      { title: "Paste URL", description: "Paste the URL into SaveReel and choose MP3 audio format.", icon: "Clipboard" },
      { title: "Download Audio", description: "Save your high-bitrate MP3 file ready for offline listening on any device.", icon: "Download" },
    ],
    features: [
      { title: "High Bitrate 192kbps+", description: "Encodes clean, crisp audio matching source master streams.", icon: "Music" },
      { title: "Universal Device Compatibility", description: "MP3 files play seamlessly on iOS, Android, PC, Mac, and car systems.", icon: "Sparkles" },
      { title: "Fast Conversion", description: "Direct ffmpeg audio extraction without lengthy server queues.", icon: "Zap" },
      { title: "Safe & Private", description: "Zero spyware, malware, or popup redirects.", icon: "Shield" },
    ],
    canonical_url: "https://savereel.pro/youtube-to-mp3",
    faqs: [
      { question: "What audio quality can I expect from YouTube to MP3?", answer: "SaveReel extracts audio at 192kbps matching the highest fidelity audio stream encoded on YouTube servers.", is_global: 0 },
      { question: "Is there an M4A option available?", answer: "Yes, SaveReel also supports original AAC/M4A audio container downloads.", is_global: 0 },
    ],
  },
  {
    slug: "tiktok-video-downloader",
    title: "TikTok Downloader Without Watermark (HD) | SaveReel.pro",
    meta_description:
      "Free TikTok video downloader without watermark. Save clean HD 1080p MP4 videos or extract MP3 audio. Fast, safe, and works on all mobile devices.",
    h1: "TikTok Downloader Without Watermark - Save HD MP4",
    intro:
      "Download TikTok videos without the bouncing watermark or username handle. Save clean 1080p MP4 video and original sound directly to your phone.",
    howto_steps: [
      { title: "Copy TikTok Link", description: "In the TikTok app, tap Share on the video and select Copy Link.", icon: "Link" },
      { title: "Paste URL", description: "Paste the TikTok link into the box above and click Download.", icon: "Clipboard" },
      { title: "Save No Watermark MP4", description: "Select 'MP4 Without Watermark' to download the clean HD video.", icon: "Download" },
    ],
    features: [
      { title: "No Watermark Logo", description: "Pulls the clean raw video directly before TikTok stamps their logo overlay.", icon: "Sparkles" },
      { title: "HD 1080p Quality", description: "Maintains crisp original resolution for crystal clear playback.", icon: "Zap" },
      { title: "Sound & MP3 Extractor", description: "Save trending TikTok background audio and sound effects separately.", icon: "Music" },
      { title: "Works on All Phones", description: "Compatible with iPhone, iPad, Android smartphones, and desktop computers.", icon: "Shield" },
    ],
    canonical_url: "https://savereel.pro/tiktok-video-downloader",
    faqs: [
      { question: "How does SaveReel remove the TikTok watermark?", answer: "SaveReel accesses the raw original stream before the logo overlay is added.", is_global: 0 },
      { question: "Do I need to sign in to my TikTok account?", answer: "No login credentials or account connections are ever needed.", is_global: 0 },
    ],
  },
  {
    slug: "instagram-reels-downloader",
    title: "Instagram Reels Downloader - Free HD MP4 | SaveReel.pro",
    meta_description:
      "Free Instagram Reels Downloader. Save Reels, clips, and videos in 1080p Full HD MP4 with original audio. No login or app installation required.",
    h1: "Instagram Reels Downloader - Save 1080p HD Reels",
    intro:
      "Save Instagram Reels, clips, and videos in Full HD 1080p MP4 with clear original audio. Completely free and runs in your browser.",
    howto_steps: [
      { title: "Copy Reel URL", description: "Tap the three dots (...) or Share icon on Instagram and tap Copy Link.", icon: "Link" },
      { title: "Paste URL Above", description: "Paste the Instagram link into SaveReel and click Download.", icon: "Clipboard" },
      { title: "Save to Device", description: "Download your 1080p MP4 Reel with audio directly to your camera roll or PC.", icon: "Download" },
    ],
    features: [
      { title: "1080p Full HD Quality", description: "Fetches the highest resolution stream available from Instagram.", icon: "Sparkles" },
      { title: "Original Audio Kept", description: "Guarantees music and voice tracks are retained in the downloaded MP4.", icon: "Music" },
      { title: "Zero Credentials Needed", description: "We never ask for your Instagram password, token, or account details.", icon: "Shield" },
      { title: "Mobile Optimized", description: "Works smoothly on iOS Safari and Android Chrome without app downloads.", icon: "Zap" },
    ],
    canonical_url: "https://savereel.pro/instagram-reels-downloader",
    faqs: [
      { question: "How do I download Instagram Reels with audio?", answer: "Copy the Reel link from the Instagram app, paste it into SaveReel, and click Download.", is_global: 0 },
      { question: "Can I download Reels from private Instagram accounts?", answer: "SaveReel only downloads from public profiles.", is_global: 0 },
    ],
  },
  {
    slug: "pinterest-video-downloader",
    title: "Pinterest Video Downloader - Free HD MP4 | SaveReel.pro",
    meta_description:
      "Download Pinterest videos, Idea Pins, and clips in crisp 1080p HD MP4. Free online Pinterest pin saver for iPhone, Android, and PC.",
    h1: "Pinterest Video Downloader - Save Pins in HD MP4",
    intro:
      "Save DIY tutorials, aesthetic clips, recipes, and Idea Pins from Pinterest in high definition 1080p MP4 directly to your device.",
    howto_steps: [
      { title: "Copy Pin Link", description: "Click the Share button on any Pinterest pin or copy the pin.it URL.", icon: "Link" },
      { title: "Paste into SaveReel", description: "Paste the Pinterest link into the search bar above.", icon: "Clipboard" },
      { title: "Save HD Video", description: "Click Download to save the MP4 video file to your computer or phone.", icon: "Download" },
    ],
    features: [
      { title: "Supports pin.it & Web URLs", description: "Seamlessly resolves short share links and full desktop Pinterest URLs.", icon: "Link" },
      { title: "1080p High Definition", description: "Extracts the highest bitrate video source available on Pinterest.", icon: "Sparkles" },
      { title: "Idea Pins & GIFs", description: "Download animated video pins, loops, and Idea Pin video segments.", icon: "Music" },
      { title: "No Registration", description: "Download instantly without creating an account or logging in.", icon: "Shield" },
    ],
    canonical_url: "https://savereel.pro/pinterest-video-downloader",
    faqs: [
      { question: "Does SaveReel support pin.it short links?", answer: "Yes, SaveReel automatically resolves short pin.it links to the full canonical pin and extracts the video stream.", is_global: 0 },
    ],
  },
  {
    slug: "facebook-video-downloader",
    title: "Facebook Video Downloader - Free HD MP4 | SaveReel.pro",
    meta_description:
      "Download Facebook videos, Watch clips, and Reels in Full HD 1080p MP4. Free online FB video saver. Fast, secure, and works on all devices.",
    h1: "Facebook Video Downloader - Save Public Videos in HD",
    intro:
      "Download public Facebook videos, Facebook Watch streams, and Facebook Reels in 1080p Full HD MP4 or audio format without hassle.",
    howto_steps: [
      { title: "Copy Facebook Link", description: "Click the Share button on the Facebook post and select Copy Link.", icon: "Link" },
      { title: "Paste URL", description: "Paste the facebook.com or fb.watch link into the search field.", icon: "Clipboard" },
      { title: "Download HD Video", description: "Select HD 1080p or SD quality and save the video file directly.", icon: "Download" },
    ],
    features: [
      { title: "HD 1080p & 720p Options", description: "Download in crystal-clear High Definition whenever available.", icon: "Sparkles" },
      { title: "Facebook Watch & Reels", description: "Full support for FB Watch clips, live replay videos, and Reels.", icon: "Zap" },
      { title: "Clean MP4 Output", description: "Universal MP4 format compatible with all media players and editors.", icon: "Music" },
      { title: "Safe & Free", description: "No intrusive software, adware, or personal credentials required.", icon: "Shield" },
    ],
    canonical_url: "https://savereel.pro/facebook-video-downloader",
    faqs: [
      { question: "Can I download Facebook videos in full 1080p HD?", answer: "Yes, if the original creator uploaded the video in HD, SaveReel will offer 1080p or 720p HD MP4 download options.", is_global: 0 },
    ],
  },
  {
    slug: "twitter-video-downloader",
    title: "Twitter Video Downloader - Free X MP4 | SaveReel.pro",
    meta_description:
      "Download Twitter (X) videos and GIFs in HD 1080p MP4. Free online video downloader for tweets. Fast, easy, and works across mobile and desktop.",
    h1: "Twitter (X) Video Downloader - Save HD MP4 & GIFs",
    intro:
      "Download videos, breaking news clips, and animated GIFs from X (formerly Twitter) in high-definition MP4 with zero quality loss.",
    howto_steps: [
      { title: "Copy Tweet URL", description: "Click the Share button on the tweet and select Copy Link to Tweet.", icon: "Link" },
      { title: "Paste URL", description: "Paste the twitter.com or x.com link into SaveReel and click Download.", icon: "Clipboard" },
      { title: "Select Quality", description: "Pick your desired video resolution (1080p, 720p, 480p) and save the MP4.", icon: "Download" },
    ],
    features: [
      { title: "Twitter & X.com Support", description: "Supports both traditional twitter.com links and modern x.com post URLs.", icon: "Link" },
      { title: "GIFs Saved as MP4", description: "Twitter GIFs are animated MP4 files which you can save in high quality.", icon: "Sparkles" },
      { title: "Bitrate Quality Ladder", description: "Choose between multiple bitrate options to balance quality and file size.", icon: "Zap" },
      { title: "No Account Required", description: "Save public tweets without logging in or connecting your Twitter account.", icon: "Shield" },
    ],
    canonical_url: "https://savereel.pro/twitter-video-downloader",
    faqs: [
      { question: "How do I download videos and GIFs from X (Twitter)?", answer: "Copy the tweet's link using the Share button, paste it into SaveReel, and select your preferred quality.", is_global: 0 },
    ],
  },
];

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
      robots_txt TEXT NOT NULL DEFAULT 'User-agent: *\nAllow: /\nDisallow: /admin/\nDisallow: /api/admin/\n\nSitemap: https://savereel.pro/sitemap.xml',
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

  const defaultUser = process.env.ADMIN_USERNAME || "admin";
  const defaultPass = process.env.ADMIN_PASSWORD || "AdminPass123!";
  const admin = await db.get("SELECT id FROM admin_users WHERE username = ?", [defaultUser]);
  if (!admin) {
    const defaultHash = bcrypt.hashSync(defaultPass, 10);
    await db.run(
      "INSERT INTO admin_users (username, password_hash, is_active) VALUES (?, ?, 1)",
      [defaultUser, defaultHash]
    );
  }

  const seo = await db.get("SELECT id FROM seo_settings WHERE id = 1");
  if (!seo) {
    await db.run(
      "INSERT INTO seo_settings (id, site_name, title_template, default_og_image, canonical_domain) VALUES (1, 'SaveReel.pro', '%s | SaveReel.pro', '/brand/og-image.png', 'https://savereel.pro')"
    );
  }

  const tracking = await db.get("SELECT id FROM tracking_settings WHERE id = 1");
  if (!tracking) {
    await db.run(
      "INSERT INTO tracking_settings (id, cookie_consent_enabled, do_not_track_enabled) VALUES (1, 1, 1)"
    );
  }

  const adCount = await db.get("SELECT COUNT(*) as c FROM ad_slots");
  if (!adCount || adCount.c === 0) {
    const defaultSlots = [
      ["header", "Header Leaderboard Banner", 0, "", "all", "all", 90],
      ["below_input", "Below URL Input Banner", 0, "", "all", "all", 90],
      ["above_formats", "Above Format Selection Card", 0, "", "all", "all", 250],
      ["footer", "Footer Leaderboard Banner", 0, "", "all", "all", 90],
      ["sidebar", "Sidebar Sticky Skyscraper", 0, "", "desktop", "all", 600],
    ];
    for (const slot of defaultSlots) {
      await db.run(
        "INSERT OR IGNORE INTO ad_slots (id, name, is_enabled, code_snippet, device_targeting, page_targeting, min_height_px) VALUES (?, ?, ?, ?, ?, ?, ?)",
        slot
      );
    }
  }

  const overlayCount = await db.get("SELECT COUNT(*) as c FROM overlay_settings");
  if (!overlayCount || overlayCount.c === 0) {
    const defaultOverlays = [
      ["promo_modal", "Feature Announcement Modal", "modal", 0, "", "delay", 5, 24, "all", "all", 0],
      ["sticky_bar", "Bottom Tip Sticky Bar", "sticky_bar", 0, "", "delay", 3, 48, "mobile", "all", 0],
      ["exit_intent", "Exit Intent Bookmark Reminder", "exit_intent", 0, "", "exit_intent", 0, 72, "desktop", "all", 0],
    ];
    for (const o of defaultOverlays) {
      await db.run(
        "INSERT OR IGNORE INTO overlay_settings (id, name, overlay_type, is_enabled, content_html, trigger_type, delay_sec, frequency_cap_hours, device_targeting, page_targeting, close_delay_sec) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
        o
      );
    }
  }

  const pagesCount = await db.get("SELECT COUNT(*) as c FROM pages");
  if (!pagesCount || pagesCount.c === 0) {
    for (const p of PAGES_SEED) {
      await db.run(
        `INSERT OR IGNORE INTO pages (slug, title, meta_description, h1, intro, howto_steps, features, is_enabled, noindex, canonical_url)
         VALUES (?, ?, ?, ?, ?, ?, ?, 1, 0, ?)`,
        [
          p.slug,
          p.title,
          p.meta_description,
          p.h1,
          p.intro,
          JSON.stringify(p.howto_steps),
          JSON.stringify(p.features),
          p.canonical_url,
        ]
      );
      for (let idx = 0; idx < p.faqs.length; idx++) {
        const faq = p.faqs[idx];
        await db.run(
          `INSERT INTO faqs (page_slug, question, answer, sort_order, is_global, is_enabled)
           VALUES (?, ?, ?, ?, ?, 1)`,
          [p.slug, faq.question, faq.answer, idx, faq.is_global]
        );
      }
    }
  }

  const auditCount = await db.get("SELECT COUNT(*) as c FROM audit_log");
  if (!auditCount || auditCount.c === 0) {
    await db.run(
      "INSERT INTO audit_log (ip, user, action, details) VALUES ('127.0.0.1', 'system', 'database_initialized', 'SaveReel.pro unified Node.js SQLite database initialized.')"
    );
  }
}
