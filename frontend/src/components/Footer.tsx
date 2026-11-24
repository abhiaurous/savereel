import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import Logo from "./Logo";
import { siteConfig } from "@/config/site";

export function Footer() {
  const landingLinks = [
    { name: "YouTube Downloader", href: "/youtube-video-downloader" },
    { name: "Shorts Downloader", href: "/youtube-shorts-downloader" },
    { name: "YouTube to MP3", href: "/youtube-to-mp3" },
    { name: "TikTok Downloader", href: "/tiktok-video-downloader" },
    { name: "Instagram Reels", href: "/instagram-reels-downloader" },
    { name: "Pinterest Downloader", href: "/pinterest-video-downloader" },
    { name: "Facebook Downloader", href: "/facebook-video-downloader" },
    { name: "Twitter / X Downloader", href: "/twitter-video-downloader" },
  ];

  return (
    <footer className="w-full border-t border-border bg-surface mt-20 transition-colors duration-150">
      <div className="max-w-content mx-auto px-4 sm:px-6 py-12 space-y-10">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6 pb-8 border-b border-border">
          {/* Logo & Tagline */}
          <div className="space-y-2">
            <Logo variant="full" size="sm" />
            <p className="text-xs text-muted max-w-sm">
              {siteConfig.tagline} Fast and clean media downloader for creator backups and offline archiving.
            </p>
          </div>

          {/* Legal Navigation */}
          <div className="flex flex-wrap gap-5 text-xs text-muted">
            <Link href="/terms" className="hover:text-text transition-colors duration-150">
              Terms of Service
            </Link>
            <Link href="/privacy" className="hover:text-text transition-colors duration-150">
              Privacy Policy
            </Link>
            <Link href="/dmca" className="hover:text-text transition-colors duration-150">
              DMCA & Copyright
            </Link>
            <Link href="/contact" className="hover:text-text transition-colors duration-150">
              Contact
            </Link>
          </div>
        </div>

        {/* Supported Platforms Grid */}
        <div className="space-y-3">
          <span className="text-xs font-semibold uppercase tracking-wider text-muted block">
            Supported Platforms
          </span>
          <div className="flex flex-wrap gap-x-6 gap-y-2 text-xs text-muted">
            {landingLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="hover:text-text transition-colors duration-150"
              >
                {link.name}
              </Link>
            ))}
          </div>
        </div>

        {/* Bottom Disclaimer and Copyright */}
        <div className="pt-6 border-t border-border flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-muted">
          <div className="flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-accent shrink-0" strokeWidth={1.5} />
            <span>Only download content you own or have permission to download.</span>
          </div>
          <p>© {new Date().getFullYear()} {siteConfig.name}. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
}
