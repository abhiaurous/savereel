"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { ChevronDown, Menu, X, Video, Music, ExternalLink } from "lucide-react";
import Logo from "./Logo";
import { ThemeToggle } from "./ThemeToggle";

const downloaders = [
  { name: "YouTube Video Downloader", href: "/youtube-video-downloader", icon: Video },
  { name: "YouTube Shorts Downloader", href: "/youtube-shorts-downloader", icon: Video },
  { name: "Instagram Reels Downloader", href: "/instagram-reels-downloader", icon: Video },
  { name: "TikTok Video Downloader", href: "/tiktok-video-downloader", icon: Video },
  { name: "Pinterest Video Downloader", href: "/pinterest-video-downloader", icon: Video },
  { name: "Facebook Video Downloader", href: "/facebook-video-downloader", icon: Video },
  { name: "Twitter / X Downloader", href: "/twitter-video-downloader", icon: Video },
  { name: "YouTube to MP3", href: "/youtube-to-mp3", icon: Music },
];

export function Navbar() {
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Close dropdown on outside click
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <header className="sticky top-0 z-40 w-full border-b border-border bg-bg/95 backdrop-blur-sm transition-colors duration-150">
      <div className="max-w-content mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
        {/* Left: Brand Logo */}
        <div className="flex items-center gap-6">
          <Logo variant="full" size="md" />
        </div>

        {/* Right Desktop Nav */}
        <nav className="hidden md:flex items-center gap-6 text-sm">
          {/* Downloaders Dropdown */}
          <div className="relative" ref={dropdownRef}>
            <button
              onClick={() => setDropdownOpen(!dropdownOpen)}
              className="flex items-center gap-1.5 text-muted hover:text-text font-medium py-2 transition-colors duration-150 focus-visible:outline-none"
              aria-expanded={dropdownOpen}
            >
              <span>Downloaders</span>
              <ChevronDown
                className={`w-4 h-4 transition-transform duration-150 ${dropdownOpen ? "rotate-180" : ""}`}
                strokeWidth={1.5}
              />
            </button>

            {dropdownOpen && (
              <div className="absolute top-full left-0 mt-2 w-64 bg-surface border border-border rounded-card shadow-sm py-2 z-50 animate-in fade-in slide-in-from-top-1 duration-150">
                <div className="px-3 py-1.5 text-xs font-semibold uppercase tracking-wider text-muted">
                  Supported Platforms
                </div>
                {downloaders.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setDropdownOpen(false)}
                    className="flex items-center gap-2.5 px-3 py-2 text-sm text-text hover:bg-border/40 transition-colors duration-150"
                  >
                    <item.icon className="w-4 h-4 text-accent shrink-0" strokeWidth={1.5} />
                    <span>{item.name}</span>
                  </Link>
                ))}
              </div>
            )}
          </div>

          {/* FAQ link */}
          <Link
            href="/#faq"
            className="text-muted hover:text-text font-medium py-2 transition-colors duration-150"
          >
            FAQ
          </Link>

          {/* Theme Toggle */}
          <ThemeToggle />
        </nav>

        {/* Mobile Nav Controls */}
        <div className="flex items-center gap-2 md:hidden">
          <ThemeToggle />
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="w-9 h-9 flex items-center justify-center rounded-card bg-surface border border-border text-text hover:bg-border/50 transition-colors duration-150"
            aria-label="Toggle navigation menu"
          >
            {mobileMenuOpen ? (
              <X className="w-5 h-5" strokeWidth={1.5} />
            ) : (
              <Menu className="w-5 h-5" strokeWidth={1.5} />
            )}
          </button>
        </div>
      </div>

      {/* Mobile Menu Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden border-b border-border bg-surface px-4 py-4 space-y-4">
          <div className="text-xs font-semibold uppercase tracking-wider text-muted px-2">
            Downloaders
          </div>
          <div className="grid grid-cols-1 gap-1">
            {downloaders.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-2.5 px-3 py-2 text-sm rounded-card text-text hover:bg-border/40 transition-colors duration-150"
              >
                <item.icon className="w-4 h-4 text-accent shrink-0" strokeWidth={1.5} />
                <span>{item.name}</span>
              </Link>
            ))}
          </div>
          <div className="border-t border-border pt-3">
            <Link
              href="/#faq"
              onClick={() => setMobileMenuOpen(false)}
              className="block px-3 py-2 text-sm font-medium text-text hover:bg-border/40 rounded-card transition-colors duration-150"
            >
              FAQ
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
