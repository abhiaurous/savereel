"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { UrlInput } from "@/components/UrlInput";
import { PlatformBadges } from "@/components/PlatformBadges";
import { SkeletonLoader } from "@/components/SkeletonLoader";
import { ResultCard } from "@/components/ResultCard";
import { Toast } from "@/components/Toast";
import { AdSlot } from "@/components/AdSlot";
import { MediaInfo } from "@/lib/types";
import { fetchMediaInfo, CustomApiError } from "@/lib/api";
import { siteConfig } from "@/config/site";
import {
  Sparkles,
  Shield,
  Zap,
  Music,
  Lock,
  Upload,
  FileText,
  X,
  ExternalLink,
  Terminal,
  ChevronDown,
  ArrowRight,
  Check,
} from "lucide-react";

export default function HomePage() {
  const [url, setUrl] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [media, setMedia] = useState<MediaInfo | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [openFaq, setOpenFaq] = useState<number | null>(null);
  const [publicFaqs, setPublicFaqs] = useState<any[]>([]);

  // Authentication & Cookies state
  const [authError, setAuthError] = useState<{
    message: string;
    helpUrl: string;
    localDownloadUrl: string;
  } | null>(null);
  const [cookiesFile, setCookiesFile] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const fetchFaqs = async () => {
      try {
        const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000";
        const res = await fetch(`${API_BASE}/api/public/config`);
        if (res.ok) {
          const data = await res.json();
          const faqs = data.faqs?.filter((f: any) => f.is_global || f.page_slug === "home") || [];
          if (faqs.length > 0) setPublicFaqs(faqs);
        }
      } catch {
        // ignore network error
      }
    };
    fetchFaqs();
  }, []);

  const handleFetch = async (targetUrl: string, fileToUse?: File | null) => {
    if (!targetUrl.trim()) return;
    setIsLoading(true);
    setErrorMessage(null);
    setMedia(null);

    const activeCookieFile = fileToUse !== undefined ? fileToUse : cookiesFile;

    try {
      const data = await fetchMediaInfo(targetUrl, activeCookieFile);
      setMedia(data);
      setAuthError(null);
    } catch (err: any) {
      const apiErr = err as CustomApiError;
      if (apiErr.code === "login_required") {
        setAuthError({
          message:
            apiErr.message ||
            "Account authentication or login is required to access this media. The platform has restricted anonymous public viewing.",
          helpUrl: apiErr.help_url || "/how-to-export-cookies",
          localDownloadUrl: apiErr.local_download_url || "/local-download",
        });
      } else {
        setErrorMessage(err.message || "Failed to extract video details.");
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleReset = () => {
    setMedia(null);
    setUrl("");
    setAuthError(null);
    setCookiesFile(null);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setCookiesFile(file);
    }
  };

  const removeSelectedFile = () => {
    setCookiesFile(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const supportedLandingPages = [
    { title: "YouTube Video Downloader", slug: "youtube-video-downloader", desc: "1080p Full HD MP4 & MP3 audio" },
    { title: "YouTube Shorts Downloader", slug: "youtube-shorts-downloader", desc: "Save vertical clips to gallery" },
    { title: "YouTube to MP3 Converter", slug: "youtube-to-mp3", desc: "192kbps/320kbps high fidelity audio" },
    { title: "TikTok Downloader", slug: "tiktok-video-downloader", desc: "Download clean videos without watermark" },
    { title: "Instagram Reels Downloader", slug: "instagram-reels-downloader", desc: "Save Reels in 1080p with audio" },
    { title: "Pinterest Video Downloader", slug: "pinterest-video-downloader", desc: "Save DIY tutorials & Idea Pins" },
    { title: "Facebook Video Downloader", slug: "facebook-video-downloader", desc: "Public Watch streams & Reels" },
    { title: "Twitter (X) Downloader", slug: "twitter-video-downloader", desc: "High quality tweet videos & GIFs" },
  ];

  // Schema Markup
  const webAppSchema = {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: `${siteConfig.shortName} - ${siteConfig.tagline}`,
    url: siteConfig.url,
    description: siteConfig.description,
    applicationCategory: "MultimediaApplication",
    operatingSystem: "All",
    offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
  };

  const defaultFaqs = [
    { question: `Is ${siteConfig.shortName} completely free to use?`, answer: `Yes, ${siteConfig.shortName} is 100% free with no hidden subscriptions, daily limits, or software installation requirements.` },
    { question: "Do downloaded 1080p videos include audio?", answer: `Yes. ${siteConfig.shortName} automatically merges video and audio tracks via server-side ffmpeg processing, ensuring every HD video plays with audio.` },
    { question: "Can I download videos on iPhone and Android?", answer: `Yes. ${siteConfig.shortName} runs directly inside mobile web browsers (Safari, Chrome, Firefox). On iOS, saved files can be sent directly to your Photos camera roll.` },
    { question: `What platforms does ${siteConfig.shortName} support?`, answer: `${siteConfig.shortName} supports YouTube (including Shorts), TikTok, Instagram Reels, Pinterest, Facebook, and X (Twitter).` },
  ];

  const faqsToRender = publicFaqs.length > 0 ? publicFaqs : defaultFaqs;

  return (
    <main className="max-w-content mx-auto px-4 sm:px-6 pt-12 sm:pt-20 pb-20">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(webAppSchema) }}
      />

      {/* Header Ad Slot */}
      <AdSlot id="header" />

      {/* Hero Section */}
      <div className="text-center space-y-4 mb-8 max-w-hero mx-auto">
        {/* Pill Badge above heading */}
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-pill text-xs font-medium bg-surface border border-border text-muted">
          <Sparkles className="w-3.5 h-3.5 text-accent" strokeWidth={1.5} />
          <span>Save videos in seconds.</span>
        </div>

        {/* H1 Heading */}
        <h1 className="text-3xl sm:text-5xl md:text-6xl font-bold tracking-tight text-text leading-tight">
          Save videos in seconds
        </h1>

        {/* One-line subtext */}
        <p className="text-sm sm:text-base text-muted max-w-xl mx-auto leading-relaxed">
          Fast, clean video downloader for YouTube, Shorts, TikTok, Instagram Reels, Pinterest, Facebook, and X.
        </p>
      </div>

      {/* URL Input Row */}
      <UrlInput
        url={url}
        setUrl={(newUrl) => {
          setUrl(newUrl);
          if (authError) setAuthError(null);
        }}
        onSubmit={(u) => handleFetch(u)}
        isLoading={isLoading}
      />

      {/* Below Input Ad Slot */}
      <AdSlot id="below_input" />

      {/* Quiet Text Pills */}
      <PlatformBadges currentUrl={url} />

      {/* Authentication Required / Per-Request Cookies Modal Card */}
      {authError && !isLoading && (
        <div className="w-full max-w-hero mx-auto mt-6 p-6 rounded-card border border-amber-300 dark:border-amber-800/60 bg-amber-50/50 dark:bg-amber-950/20">
          <div className="flex items-start gap-3.5">
            <div className="p-2 rounded-card bg-amber-100 dark:bg-amber-900/60 text-amber-700 dark:text-amber-400 shrink-0">
              <Lock className="w-5 h-5" strokeWidth={1.5} />
            </div>

            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between">
                <h3 className="text-sm sm:text-base font-bold text-amber-900 dark:text-amber-200">
                  Authentication Required
                </h3>
                <span className="px-2 py-0.5 rounded-card text-xs font-semibold bg-amber-200/70 dark:bg-amber-900/50 text-amber-800 dark:text-amber-300">
                  HTTP 403
                </span>
              </div>

              <p className="text-xs sm:text-sm text-amber-800/90 dark:text-amber-300/90 mt-1 leading-relaxed">
                {authError.message}
              </p>

              {/* Cookies Upload Section */}
              <div className="mt-4 p-4 rounded-card bg-bg border border-border space-y-3">
                <div className="flex items-center justify-between">
                  <label className="text-xs sm:text-sm font-semibold text-text flex items-center gap-1.5">
                    <Upload className="w-4 h-4 text-accent" strokeWidth={1.5} />
                    <span>Upload Netscape cookies.txt (Optional)</span>
                  </label>
                  <Link
                    href={authError.helpUrl}
                    className="text-xs font-medium text-accent hover:underline flex items-center gap-1"
                  >
                    <span>How to export cookies?</span>
                    <ExternalLink className="w-3 h-3" strokeWidth={1.5} />
                  </Link>
                </div>

                <div className="flex flex-col sm:flex-row items-center gap-3">
                  <input
                    type="file"
                    ref={fileInputRef}
                    accept=".txt,.cookies"
                    onChange={handleFileChange}
                    className="block w-full text-xs text-muted file:mr-3 file:py-1.5 file:px-3 file:rounded-card file:border file:border-border file:text-xs file:font-medium file:bg-surface file:text-text cursor-pointer"
                  />

                  {cookiesFile && (
                    <div className="flex items-center gap-2 px-3 py-1.5 rounded-card bg-surface border border-border text-xs text-text shrink-0">
                      <FileText className="w-3.5 h-3.5 text-accent" strokeWidth={1.5} />
                      <span className="font-mono truncate max-w-[150px]">{cookiesFile.name}</span>
                      <button
                        type="button"
                        onClick={removeSelectedFile}
                        className="text-muted hover:text-red-500"
                      >
                        <X className="w-3.5 h-3.5" strokeWidth={1.5} />
                      </button>
                    </div>
                  )}

                  <button
                    type="button"
                    disabled={!cookiesFile || isLoading}
                    onClick={() => handleFetch(url, cookiesFile)}
                    className="px-4 py-2 rounded-card bg-accent hover:bg-accent-hover disabled:opacity-50 text-white font-semibold text-xs sm:text-sm transition-colors shrink-0"
                  >
                    Retry with Cookies
                  </button>
                </div>

                {/* Privacy Notice */}
                <div className="flex items-center gap-2 text-xs text-muted pt-2 border-t border-border">
                  <Shield className="w-3.5 h-3.5 text-emerald-500 shrink-0" strokeWidth={1.5} />
                  <span>
                    Your cookies are used only for this download and deleted immediately.
                  </span>
                </div>
              </div>

              {/* Local Download Alternative */}
              <div className="mt-3 pt-3 border-t border-amber-200 dark:border-amber-800/60 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="text-amber-800 dark:text-amber-300">
                  Prefer downloading locally?
                </span>
                <Link
                  href={authError.localDownloadUrl}
                  className="font-semibold text-amber-900 dark:text-amber-200 hover:underline inline-flex items-center gap-1.5"
                >
                  <Terminal className="w-3.5 h-3.5" strokeWidth={1.5} />
                  <span>Use Simple Local Download</span>
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Loading Skeleton */}
      {isLoading && <SkeletonLoader />}

      {/* Result Card & Above Formats Ad */}
      {media && !isLoading && (
        <div className="mt-6">
          <AdSlot id="above_formats" />
          <ResultCard media={media} onReset={handleReset} />
        </div>
      )}

      {/* 3 Feature Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-6 mt-20 pt-12 border-t border-border">
        <div className="p-6 rounded-card bg-surface border border-border flex flex-col justify-between space-y-3">
          <div className="w-9 h-9 rounded-card bg-bg border border-border flex items-center justify-center text-accent">
            <Zap className="w-5 h-5" strokeWidth={1.5} />
          </div>
          <div>
            <h3 className="font-semibold text-base text-text">High Quality</h3>
            <p className="text-xs text-muted mt-1 leading-relaxed">
              Download Full HD 1080p and up to 4K resolutions with merged audio tracks.
            </p>
          </div>
        </div>

        <div className="p-6 rounded-card bg-surface border border-border flex flex-col justify-between space-y-3">
          <div className="w-9 h-9 rounded-card bg-bg border border-border flex items-center justify-center text-accent">
            <Music className="w-5 h-5" strokeWidth={1.5} />
          </div>
          <div>
            <h3 className="font-semibold text-base text-text">Audio Extraction</h3>
            <p className="text-xs text-muted mt-1 leading-relaxed">
              Extract high-fidelity MP3 audio up to 320kbps in a single click.
            </p>
          </div>
        </div>

        <div className="p-6 rounded-card bg-surface border border-border flex flex-col justify-between space-y-3">
          <div className="w-9 h-9 rounded-card bg-bg border border-border flex items-center justify-center text-accent">
            <Shield className="w-5 h-5" strokeWidth={1.5} />
          </div>
          <div>
            <h3 className="font-semibold text-base text-text">No Sign-Up</h3>
            <p className="text-xs text-muted mt-1 leading-relaxed">
              Instant access without registration, accounts, or software installs.
            </p>
          </div>
        </div>
      </section>

      {/* 3-Step "How to Download" with Numbered Circles (1, 2, 3), not cards */}
      <section className="mt-16 pt-12 border-t border-border">
        <div className="text-center mb-10">
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-text">
            How to download
          </h2>
          <p className="text-xs sm:text-sm text-muted mt-1">
            Three simple steps to save any public video or audio track.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-4xl mx-auto">
          <div className="flex flex-col items-center text-center space-y-3">
            <div className="w-10 h-10 rounded-full border border-border bg-surface text-accent font-bold text-sm flex items-center justify-center">
              1
            </div>
            <h4 className="font-semibold text-sm sm:text-base text-text">Copy Link</h4>
            <p className="text-xs text-muted leading-relaxed max-w-xs">
              Copy the video URL from YouTube, Instagram Reels, TikTok, Pinterest, Facebook, or X.
            </p>
          </div>

          <div className="flex flex-col items-center text-center space-y-3">
            <div className="w-10 h-10 rounded-full border border-border bg-surface text-accent font-bold text-sm flex items-center justify-center">
              2
            </div>
            <h4 className="font-semibold text-sm sm:text-base text-text">Paste & Fetch</h4>
            <p className="text-xs text-muted leading-relaxed max-w-xs">
              Paste the URL into the input field above and click Download to parse media streams.
            </p>
          </div>

          <div className="flex flex-col items-center text-center space-y-3">
            <div className="w-10 h-10 rounded-full border border-border bg-surface text-accent font-bold text-sm flex items-center justify-center">
              3
            </div>
            <h4 className="font-semibold text-sm sm:text-base text-text">Save Media</h4>
            <p className="text-xs text-muted leading-relaxed max-w-xs">
              Select your preferred video resolution (1080p, 720p) or audio format (MP3) to save.
            </p>
          </div>
        </div>
      </section>

      {/* Supported Platforms Links Grid */}
      <section className="mt-16 pt-12 border-t border-border">
        <div className="text-center mb-8">
          <h2 className="text-xl sm:text-2xl font-bold text-text">
            Platform-Specific Downloaders
          </h2>
          <p className="text-xs sm:text-sm text-muted mt-1">
            Dedicated tools tailored for specific platforms and formats.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {supportedLandingPages.map((p) => (
            <Link
              key={p.slug}
              href={`/${p.slug}`}
              className="p-4 rounded-card bg-surface border border-border hover:border-accent transition-colors duration-150 group flex flex-col justify-between"
            >
              <div>
                <span className="font-semibold text-sm text-text group-hover:text-accent transition-colors block">
                  {p.title}
                </span>
                <span className="text-xs text-muted mt-1 block">{p.desc}</span>
              </div>
              <div className="mt-3 flex items-center text-xs font-medium text-accent">
                <span>Open tool</span>
                <ArrowRight className="w-3.5 h-3.5 ml-1 group-hover:translate-x-0.5 transition-transform" strokeWidth={1.5} />
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Clean FAQ Accordion */}
      <section id="faq" className="mt-16 pt-12 border-t border-border max-w-hero mx-auto">
        <div className="text-center mb-8">
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-text">
            Frequently Asked Questions
          </h2>
          <p className="text-xs sm:text-sm text-muted mt-1">
            Common questions about using {siteConfig.shortName}.
          </p>
        </div>

        <div className="space-y-2.5">
          {faqsToRender.map((faq: any, index: number) => {
            const isOpen = openFaq === index;
            return (
              <div
                key={index}
                className="rounded-card border border-border bg-surface overflow-hidden transition-colors duration-150"
              >
                <button
                  onClick={() => setOpenFaq(isOpen ? null : index)}
                  className="w-full p-4 text-left flex items-center justify-between text-sm sm:text-base font-semibold text-text"
                  aria-expanded={isOpen}
                >
                  <span>{faq.question}</span>
                  <ChevronDown
                    className={`w-4 h-4 text-muted transition-transform duration-150 shrink-0 ${
                      isOpen ? "rotate-180 text-accent" : ""
                    }`}
                    strokeWidth={1.5}
                  />
                </button>
                {isOpen && (
                  <div className="px-4 pb-4 text-xs sm:text-sm text-muted leading-relaxed border-t border-border pt-3">
                    {faq.answer}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Bottom Footer Ad Slot */}
      <AdSlot id="footer" />

      {/* Floating Error Toast */}
      <Toast message={errorMessage} onClose={() => setErrorMessage(null)} />
    </main>
  );
}
