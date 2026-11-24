"use client";

import Link from "next/link";
import { SUPPORTED_PLATFORMS, detectPlatform } from "@/lib/platformDetector";
import { PlatformKey } from "@/lib/types";

interface PlatformBadgesProps {
  currentUrl?: string;
}

const platformRoutes: Record<string, string> = {
  youtube: "/youtube-video-downloader",
  shorts: "/youtube-shorts-downloader",
  instagram: "/instagram-reels-downloader",
  tiktok: "/tiktok-video-downloader",
  pinterest: "/pinterest-video-downloader",
  facebook: "/facebook-video-downloader",
  twitter: "/twitter-video-downloader",
};

export function PlatformBadges({ currentUrl = "" }: PlatformBadgesProps) {
  const activePlatform: PlatformKey = detectPlatform(currentUrl);

  return (
    <div className="w-full flex flex-wrap items-center justify-center gap-2 sm:gap-2.5 my-6">
      {SUPPORTED_PLATFORMS.map((platform) => {
        const isActive = activePlatform === platform.key;
        const href = platformRoutes[platform.key] || `/${platform.key}-video-downloader`;

        return (
          <Link
            key={platform.key}
            href={href}
            className={`px-3 py-1 rounded-pill text-xs font-medium border transition-colors duration-150 ${
              isActive
                ? "bg-accent/10 border-accent text-accent"
                : "bg-surface border-border text-muted hover:text-text hover:border-muted"
            }`}
          >
            <span className="flex items-center gap-1.5">
              {isActive && (
                <span className="w-1.5 h-1.5 rounded-full bg-accent animate-pulse" />
              )}
              {platform.name}
            </span>
          </Link>
        );
      })}
    </div>
  );
}
