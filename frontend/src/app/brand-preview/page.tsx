"use client";

import React from "react";
import Image from "next/image";
import Logo, { LogoIcon, Wordmark } from "@/components/Logo";
import { ResultCard } from "@/components/ResultCard";
import { MediaInfo } from "@/lib/types";

const mockMedia: MediaInfo = {
  url: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
  title: "Rick Astley - Never Gonna Give You Up (Official Music Video)",
  thumbnail: "https://i.ytimg.com/vi/dQw4w9WgXcQ/maxresdefault.jpg",
  duration: 213,
  uploader: "Rick Astley",
  platform: "YouTube",
  formats: [
    { type: "video", height: 1080, format_id: "137+140", raw_format_id: "137", resolution: "1080p", ext: "mp4", label: "1080p Full HD", filesize: 50541363, filesize_formatted: "48.2 MB" },
    { type: "video", height: 720, format_id: "22", raw_format_id: "22", resolution: "720p", ext: "mp4", label: "720p HD", filesize: 25690112, filesize_formatted: "24.5 MB" },
    { type: "video", height: 360, format_id: "18", raw_format_id: "18", resolution: "360p", ext: "mp4", label: "360p SD", filesize: 12687769, filesize_formatted: "12.1 MB" },
    { type: "audio", format_id: "140", raw_format_id: "140", resolution: "audio", ext: "mp3", label: "MP3 Audio (320kbps)", filesize: 8598323, filesize_formatted: "8.2 MB", audio_format: "mp3" },
    { type: "audio", format_id: "140-m4a", raw_format_id: "140", resolution: "audio", ext: "m4a", label: "M4A Audio (192kbps)", filesize: 5347737, filesize_formatted: "5.1 MB", audio_format: "m4a" }
  ]
};

export default function BrandPreviewPage() {
  const sizes = [16, 32, 64] as const;

  return (
    <div className="min-h-screen bg-slate-100 dark:bg-slate-950 p-6 md:p-12 space-y-12 font-sans">
      <header className="max-w-5xl mx-auto border-b pb-6 dark:border-slate-800">
        <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
          SaveReel.pro Brand & Logo Review
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Reviewing logomark concept, sizes (16px, 32px, 64px), light/dark themes, full wordmarks, and alternative proposals.
        </p>
      </header>

      {/* SECTION 1: PRIMARY LOGOMARK AT 16px, 32px, 64px ON LIGHT & DARK */}
      <section className="max-w-5xl mx-auto bg-white dark:bg-slate-900 rounded-2xl p-8 border border-slate-200 dark:border-slate-800 shadow-sm space-y-6">
        <div>
          <span className="inline-block px-2.5 py-1 text-xs font-semibold rounded-full bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 mb-2">
            Primary Concept
          </span>
          <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">
            Logomark: Play Triangle + Downward Download Arrow
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Rounded-square container with minimal play triangle forming above a downward download arrow. Tested at 16px, 32px, and 64px.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {/* Light Background Showcase */}
          <div className="p-6 rounded-xl bg-white border border-slate-200 space-y-6 shadow-sm">
            <div className="flex items-center justify-between border-b pb-3 border-slate-100">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Light Background (#FFFFFF)
              </span>
              <span className="text-xs text-indigo-600 font-medium">Accent #4F46E5</span>
            </div>

            <div className="flex items-end gap-10">
              {sizes.map((s) => (
                <div key={s} className="flex flex-col items-center gap-2">
                  <div className="p-2 border border-dashed border-slate-200 rounded flex items-center justify-center">
                    <LogoIcon size={s} theme="light" />
                  </div>
                  <span className="text-xs font-mono text-slate-400">{s}px</span>
                </div>
              ))}

              <div className="flex flex-col items-center gap-2">
                <div className="p-2 border border-dashed border-slate-200 rounded flex items-center justify-center">
                  <LogoIcon size={96} theme="light" />
                </div>
                <span className="text-xs font-mono text-slate-400">96px</span>
              </div>
            </div>
          </div>

          {/* Dark Background Showcase */}
          <div className="p-6 rounded-xl bg-[#0B0D12] border border-[#232733] space-y-6 shadow-sm">
            <div className="flex items-center justify-between border-b pb-3 border-[#232733]">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Dark Background (#0B0D12)
              </span>
              <span className="text-xs text-indigo-400 font-medium">Accent #6366F1</span>
            </div>

            <div className="flex items-end gap-10">
              {sizes.map((s) => (
                <div key={s} className="flex flex-col items-center gap-2">
                  <div className="p-2 border border-dashed border-[#232733] rounded flex items-center justify-center">
                    <LogoIcon size={s} theme="dark" />
                  </div>
                  <span className="text-xs font-mono text-slate-500">{s}px</span>
                </div>
              ))}

              <div className="flex flex-col items-center gap-2">
                <div className="p-2 border border-dashed border-[#232733] rounded flex items-center justify-center">
                  <LogoIcon size={96} theme="dark" />
                </div>
                <span className="text-xs font-mono text-slate-500">96px</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 2: FULL LOGO (ICON + WORDMARK) */}
      <section className="max-w-5xl mx-auto bg-white dark:bg-slate-900 rounded-2xl p-8 border border-slate-200 dark:border-slate-800 shadow-sm space-y-6">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">
            Full Logo: Icon + Wordmark Variants
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            &ldquo;SaveReel&rdquo; in modern geometric sans-serif (weight 600) with &ldquo;.pro&rdquo; in lighter weight (400) and brand accent color.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {/* Light Theme */}
          <div className="p-6 rounded-xl bg-[#FFFFFF] border border-[#E5E7EB] space-y-6">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 block">
              Light Theme (Surface #FFFFFF)
            </span>
            <div className="space-y-4">
              <div>
                <span className="text-xs text-slate-400 font-mono block mb-1">Small (24px)</span>
                <Logo size="sm" theme="light" asLink={false} />
              </div>
              <div>
                <span className="text-xs text-slate-400 font-mono block mb-1">Medium / Default (32px)</span>
                <Logo size="md" theme="light" asLink={false} />
              </div>
              <div>
                <span className="text-xs text-slate-400 font-mono block mb-1">Large (40px)</span>
                <Logo size="lg" theme="light" asLink={false} />
              </div>
            </div>
          </div>

          {/* Dark Theme */}
          <div className="p-6 rounded-xl bg-[#0B0D12] border border-[#232733] space-y-6">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400 block">
              Dark Theme (Surface #0B0D12)
            </span>
            <div className="space-y-4">
              <div>
                <span className="text-xs text-slate-500 font-mono block mb-1">Small (24px)</span>
                <Logo size="sm" theme="dark" asLink={false} />
              </div>
              <div>
                <span className="text-xs text-slate-500 font-mono block mb-1">Medium / Default (32px)</span>
                <Logo size="md" theme="dark" asLink={false} />
              </div>
              <div>
                <span className="text-xs text-slate-500 font-mono block mb-1">Large (40px)</span>
                <Logo size="lg" theme="dark" asLink={false} />
              </div>
            </div>
          </div>
        </div>

        {/* Monochrome Version */}
        <div className="p-6 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700/60 flex items-center justify-between">
          <div>
            <h3 className="font-semibold text-slate-800 dark:text-slate-200 text-sm">Monochrome Variant</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">For black & white printing or single-ink contexts</p>
          </div>
          <div className="flex items-center gap-6">
            <img src="/brand/logo-mono.svg" alt="Monochrome Logo" className="h-8" />
          </div>
        </div>
      </section>

      {/* SECTION 3: 2 DESIGN ALTERNATIVES */}
      <section className="max-w-5xl mx-auto bg-white dark:bg-slate-900 rounded-2xl p-8 border border-slate-200 dark:border-slate-800 shadow-sm space-y-6">
        <div>
          <span className="inline-block px-2.5 py-1 text-xs font-semibold rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 mb-2">
            Comparison
          </span>
          <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">
            Design Alternatives for Review
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            In case you prefer an alternate visual treatment of the play triangle and download arrow:
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Concept A */}
          <div className="p-5 rounded-xl border-2 border-indigo-500 dark:border-indigo-400 bg-indigo-50/20 dark:bg-indigo-950/20 space-y-4">
            <div className="flex items-center justify-between">
              <span className="font-bold text-sm text-indigo-700 dark:text-indigo-300">Concept A (Recommended)</span>
              <span className="text-[10px] bg-indigo-600 text-white font-semibold px-2 py-0.5 rounded">Current</span>
            </div>
            <div className="h-28 bg-white dark:bg-[#12151C] rounded-lg border border-slate-200 dark:border-slate-800 flex items-center justify-center gap-4">
              <LogoIcon size={48} theme="auto" />
              <LogoIcon size={24} theme="auto" />
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              Play triangle directly atop crisp downward arrow. Maximum legibility at small sizes (16-24px), clean balance.
            </p>
          </div>

          {/* Alternative 1 */}
          <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#12151C] space-y-4">
            <span className="font-bold text-sm text-slate-900 dark:text-slate-100">Alternative 1</span>
            <div className="h-28 bg-slate-50 dark:bg-[#0B0D12] rounded-lg border border-slate-200 dark:border-slate-800 flex items-center justify-center gap-4">
              <img src="/brand/icon-alt1.svg" alt="Alt 1 (48px)" className="w-12 h-12" />
              <img src="/brand/icon-alt1.svg" alt="Alt 1 (24px)" className="w-6 h-6" />
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              Ghosted play triangle with an integrated center download arrow cutting through.
            </p>
          </div>

          {/* Alternative 2 */}
          <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#12151C] space-y-4">
            <span className="font-bold text-sm text-slate-900 dark:text-slate-100">Alternative 2</span>
            <div className="h-28 bg-slate-50 dark:bg-[#0B0D12] rounded-lg border border-slate-200 dark:border-slate-800 flex items-center justify-center gap-4">
              <img src="/brand/icon-alt2.svg" alt="Alt 2 (48px)" className="w-12 h-12" />
              <img src="/brand/icon-alt2.svg" alt="Alt 2 (24px)" className="w-6 h-6" />
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              Geometric play triangle pairing with a download arrow and bottom base line tray.
            </p>
          </div>
        </div>
      </section>

      {/* SECTION 4: OG IMAGE PREVIEW */}
      <section className="max-w-5xl mx-auto bg-white dark:bg-slate-900 rounded-2xl p-8 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">
            Open Graph Social Card (1200x630)
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Generated raster image for social sharing across Twitter, Facebook, WhatsApp, and Discord.
          </p>
        </div>
        <div className="rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800">
          <img src="/brand/og-image.png" alt="Open Graph Card" className="w-full h-auto object-cover" />
        </div>
      </section>
      {/* SECTION 5: REDESIGNED RESULT CARD SHOWCASE */}
      <section className="max-w-5xl mx-auto bg-white dark:bg-slate-900 rounded-2xl p-8 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
        <div>
          <span className="inline-block px-2.5 py-1 text-xs font-semibold rounded-full bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 mb-2">
            Phase 4 Component
          </span>
          <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">
            Minimalist Result Card
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Featuring 16:9 thumbnail, uploader/duration badges, segmented Video/Audio tabs, clean quality rows, and secondary ZIP download link.
          </p>
        </div>

        <div className="p-6 bg-slate-50 dark:bg-[#0B0D12] rounded-xl border border-slate-200 dark:border-slate-800">
          <ResultCard media={mockMedia} onReset={() => {}} />
        </div>
      </section>
    </div>
  );
}
