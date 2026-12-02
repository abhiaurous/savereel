import { getDb } from "./db";

let cachedConfig: Record<string, any> | null = null;
let cacheTimestamp = 0;
const CACHE_TTL_MS = 60_000;

export function invalidatePublicConfigCache() {
  cachedConfig = null;
  cacheTimestamp = 0;
}

export async function getPublicConfigData() {
  const now = Date.now();
  if (cachedConfig && now - cacheTimestamp < CACHE_TTL_MS) {
    return cachedConfig;
  }

  const db = await getDb();

  const [pages, faqs, seo, tracking, adSlots, overlays] = await Promise.all([
    db.all("SELECT * FROM pages WHERE is_enabled = 1 ORDER BY slug ASC"),
    db.all("SELECT * FROM faqs WHERE is_enabled = 1 ORDER BY sort_order ASC, id ASC"),
    db.get("SELECT site_name, title_template, default_og_image, canonical_domain, robots_txt FROM seo_settings WHERE id = 1"),
    db.get("SELECT ga4_id, gtm_id, meta_pixel_id, clarity_id, custom_head_script, custom_body_script, cookie_consent_enabled, do_not_track_enabled FROM tracking_settings WHERE id = 1"),
    db.all("SELECT * FROM ad_slots WHERE is_enabled = 1"),
    db.all("SELECT * FROM overlay_settings WHERE is_enabled = 1"),
  ]);

  const parsedPages = pages.map((p) => ({
    slug: p.slug,
    title: p.title,
    meta_description: p.meta_description,
    h1: p.h1,
    intro: p.intro,
    howto_steps: typeof p.howto_steps === "string" ? JSON.parse(p.howto_steps || "[]") : p.howto_steps,
    features: typeof p.features === "string" ? JSON.parse(p.features || "[]") : p.features,
    noindex: !!p.noindex,
    canonical_url: p.canonical_url,
  }));

  const parsedFaqs = faqs.map((f) => ({
    id: f.id,
    page_slug: f.page_slug,
    question: f.question,
    answer: f.answer,
    sort_order: f.sort_order,
    is_global: !!f.is_global,
  }));

  const adsMap: Record<string, any> = {};
  for (const slot of adSlots) {
    adsMap[slot.id] = {
      name: slot.name,
      is_enabled: !!slot.is_enabled,
      code_snippet: slot.code_snippet,
      device_targeting: slot.device_targeting,
      page_targeting: slot.page_targeting,
      min_height_px: slot.min_height_px,
    };
  }

  const parsedOverlays = overlays.map((o) => ({
    id: o.id,
    name: o.name,
    overlay_type: o.overlay_type,
    is_enabled: !!o.is_enabled,
    content_html: o.content_html,
    trigger_type: o.trigger_type,
    delay_sec: o.delay_sec,
    frequency_cap_hours: o.frequency_cap_hours,
    device_targeting: o.device_targeting,
    page_targeting: o.page_targeting,
    close_delay_sec: Math.min(5, o.close_delay_sec || 0),
  }));

  const seoData = seo || {
    site_name: "SaveReel.pro",
    title_template: "%s | SaveReel.pro",
    default_og_image: "/brand/og-image.png",
    canonical_domain: "https://savereel.pro",
  };

  cachedConfig = {
    seo: seoData,
    site: seoData,
    pages: parsedPages,
    faqs: parsedFaqs,
    tracking: tracking
      ? {
          ...tracking,
          cookie_consent_enabled: !!tracking.cookie_consent_enabled,
          do_not_track_enabled: !!tracking.do_not_track_enabled,
        }
      : {
          cookie_consent_enabled: true,
          do_not_track_enabled: true,
        },
    ad_slots: adsMap,
    overlays: parsedOverlays,
  };
  cacheTimestamp = now;
  return cachedConfig;
}
