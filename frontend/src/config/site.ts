/**
 * SaveReel.pro Centralized Site Configuration
 * Single source of truth for brand identity, domains, taglines, and metadata.
 */

export const siteConfig = {
  name: "SaveReel.pro",
  shortName: "SaveReel",
  accentSuffix: ".pro",
  tagline: "Save videos in seconds.",
  domain: "savereel.pro",
  url: process.env.NEXT_PUBLIC_SITE_URL || "https://savereel.pro",
  canonicalDomain: process.env.NEXT_PUBLIC_CANONICAL_DOMAIN || "https://savereel.pro",
  description:
    "Fast, clean online video and audio downloader for YouTube, Shorts, TikTok, Instagram Reels, Pinterest, Facebook, and X. Save 1080p MP4 or 192kbps MP3 in seconds.",
  contactEmail: "support@savereel.pro",
  dmcaEmail: "dmca@savereel.pro",
  legalNotice: "Only download content you own or have permission to download.",
  links: {
    terms: "/terms",
    privacy: "/privacy",
    dmca: "/dmca",
    contact: "/contact",
    howToExportCookies: "/how-to-export-cookies",
    localDownload: "/local-download",
  },
  supportedPlatforms: [
    { name: "YouTube", slug: "youtube-video-downloader", label: "YouTube" },
    { name: "Shorts", slug: "youtube-shorts-downloader", label: "YouTube Shorts" },
    { name: "YouTube to MP3", slug: "youtube-to-mp3", label: "YouTube to MP3" },
    { name: "TikTok", slug: "tiktok-video-downloader", label: "TikTok" },
    { name: "Reels", slug: "instagram-reels-downloader", label: "Instagram Reels" },
    { name: "Pinterest", slug: "pinterest-video-downloader", label: "Pinterest" },
    { name: "Facebook", slug: "facebook-video-downloader", label: "Facebook" },
    { name: "Twitter", slug: "twitter-video-downloader", label: "X (Twitter)" },
  ],
};

export type SiteConfig = typeof siteConfig;
