import { MetadataRoute } from "next";
import { siteConfig } from "@/config/site";
import { getPublicConfigData } from "@/lib/publicConfig";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  let domain = siteConfig.url;
  let pages: any[] = [];

  try {
    const data = await getPublicConfigData();
    domain = data.seo?.canonical_domain || domain;
    pages = data.pages || [];
  } catch {
    // Fallback if database is unavailable during build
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
      const routePath = p.slug === "home" ? "" : p.slug;
      return {
        url: `${domain}/${routePath}`,
        lastModified: now,
        changeFrequency: routePath === "" ? "daily" : "weekly",
        priority: routePath === "" ? 1.0 : 0.8,
      };
    });
}
