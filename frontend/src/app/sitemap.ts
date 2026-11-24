import { MetadataRoute } from "next";
import { siteConfig } from "@/config/site";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000";
  let domain = siteConfig.url;
  let pages: any[] = [];

  try {
    const res = await fetch(`${API_BASE}/api/public/config`, { next: { revalidate: 60 } });
    if (res.ok) {
      const data = await res.json();
      domain = data.seo?.canonical_domain || domain;
      pages = data.pages || [];
    }
  } catch {
    // Fallback if backend is unavailable during build
  }

  const defaultRoutes = [
    "",
    "youtube-video-downloader",
    "youtube-shorts-downloader",
    "youtube-to-mp3",
    "tiktok-video-downloader",
    "instagram-reels-downloader",
    "pinterest-video-downloader",
    "facebook-video-downloader",
    "twitter-video-downloader",
  ];

  const now = new Date();

  if (!pages || pages.length === 0) {
    return defaultRoutes.map((route) => ({
      url: `${domain}/${route}`,
      lastModified: now,
      changeFrequency: route === "" ? "daily" : "weekly",
      priority: route === "" ? 1.0 : 0.8,
    }));
  }

  return pages
    .filter((p) => !p.noindex)
    .map((p) => {
      const path = p.slug === "home" ? "" : p.slug;
      return {
        url: `${domain}/${path}`,
        lastModified: now,
        changeFrequency: path === "" ? "daily" : "weekly",
        priority: path === "" ? 1.0 : 0.8,
      };
    });
}
