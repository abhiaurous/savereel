import { PlatformKey } from "./types";

export interface PlatformConfig {
  key: PlatformKey;
  name: string;
  badge: string;
  color: string;
  borderColor: string;
  textColor: string;
  iconName: string;
}

export const SUPPORTED_PLATFORMS: PlatformConfig[] = [
  {
    key: "youtube",
    name: "YouTube",
    badge: "YouTube",
    color: "bg-red-500/10 hover:bg-red-500/20",
    borderColor: "border-red-500/30",
    textColor: "text-red-500",
    iconName: "Youtube",
  },
  {
    key: "shorts",
    name: "Shorts",
    badge: "YT Shorts",
    color: "bg-red-600/10 hover:bg-red-600/20",
    borderColor: "border-red-600/30",
    textColor: "text-red-600",
    iconName: "Flame",
  },
  {
    key: "instagram",
    name: "Instagram",
    badge: "IG Reels",
    color: "bg-pink-500/10 hover:bg-pink-500/20",
    borderColor: "border-pink-500/30",
    textColor: "text-pink-500",
    iconName: "Instagram",
  },
  {
    key: "tiktok",
    name: "TikTok",
    badge: "TikTok",
    color: "bg-cyan-500/10 hover:bg-cyan-500/20",
    borderColor: "border-cyan-500/30",
    textColor: "text-cyan-500",
    iconName: "Music2",
  },
  {
    key: "pinterest",
    name: "Pinterest",
    badge: "Pinterest",
    color: "bg-red-700/10 hover:bg-red-700/20",
    borderColor: "border-red-700/30",
    textColor: "text-red-700 dark:text-red-400",
    iconName: "Pin",
  },
  {
    key: "facebook",
    name: "Facebook",
    badge: "Facebook",
    color: "bg-blue-600/10 hover:bg-blue-600/20",
    borderColor: "border-blue-600/30",
    textColor: "text-blue-600",
    iconName: "Facebook",
  },
  {
    key: "twitter",
    name: "X / Twitter",
    badge: "X (Twitter)",
    color: "bg-zinc-500/10 hover:bg-zinc-500/20",
    borderColor: "border-zinc-500/30",
    textColor: "text-zinc-700 dark:text-zinc-300",
    iconName: "Twitter",
  },
];

export function detectPlatform(url: string): PlatformKey {
  if (!url) return "unknown";
  const lower = url.toLowerCase().trim();

  if (lower.includes("youtube.com/shorts/") || lower.includes("youtu.be/shorts/")) {
    return "shorts";
  }
  if (lower.includes("youtube.com") || lower.includes("youtu.be")) {
    return "youtube";
  }
  if (lower.includes("instagram.com")) {
    return "instagram";
  }
  if (lower.includes("tiktok.com")) {
    return "tiktok";
  }
  if (lower.includes("pinterest.com") || lower.includes("pin.it")) {
    return "pinterest";
  }
  if (lower.includes("facebook.com") || lower.includes("fb.watch")) {
    return "facebook";
  }
  if (lower.includes("twitter.com") || lower.includes("x.com")) {
    return "twitter";
  }
  return "unknown";
}
