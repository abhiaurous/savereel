"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { UrlInput } from "./UrlInput";
import { PlatformBadges } from "./PlatformBadges";
import { SkeletonLoader } from "./SkeletonLoader";
import { ResultCard } from "./ResultCard";
import { Toast } from "./Toast";
import { AdSlot } from "./AdSlot";
import { siteConfig } from "@/config/site";
import { MediaInfo } from "@/lib/types";
import { fetchMediaInfo, CustomApiError } from "@/lib/api";
import {
  ChevronDown,
  Sparkles,
  Lock,
  ArrowRight,
  Shield,
  Zap,
  Music,
} from "lucide-react";

export interface Step {
  title: string;
  description: string;
  icon?: string;
}

export interface Feature {
  title: string;
  description: string;
  icon?: string;
}

export interface Faq {
  question: string;
  answer: string;
}

export interface SeoPageTemplateProps {
  slug?: string;
  title: string;
  subtitle: string;
  badge: string;
  initialUrl?: string;
  steps: Step[];
  features?: Feature[];
  faqs: Faq[];
}

export function SeoPageTemplate({
  slug,
  title: initialTitle,
  subtitle: initialSubtitle,
  badge,
  initialUrl = "",
  steps: initialSteps,
  features: initialFeatures = [],
  faqs: initialFaqs,
}: SeoPageTemplateProps) {
  const [title, setTitle] = useState(initialTitle);
  const [subtitle, setSubtitle] = useState(initialSubtitle);
  const [steps, setSteps] = useState<Step[]>(initialSteps);
  const [features, setFeatures] = useState<Feature[]>(initialFeatures);
  const [faqs, setFaqs] = useState<Faq[]>(initialFaqs);

  const [url, setUrl] = useState(initialUrl);
  const [isLoading, setIsLoading] = useState(false);
  const [media, setMedia] = useState<MediaInfo | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [openFaq, setOpenFaq] = useState<number | null>(null);

  // Authentication & Cookies state
  const [authError, setAuthError] = useState<{
    message: string;
    helpUrl: string;
    localDownloadUrl: string;
  } | null>(null);
  const [cookiesFile, setCookiesFile] = useState<File | null>(null);

  // Dynamic live sync: check if admin updated content in database
  useEffect(() => {
    const fetchLiveConfig = async () => {
      try {
        const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000";
        const res = await fetch(`${API_BASE}/api/public/config`);
        if (res.ok) {
          const data = await res.json();
          const page = data.pages?.find((p: any) => p.slug === slug);
          if (page) {
            if (page.h1) setTitle(page.h1);
            if (page.intro) setSubtitle(page.intro);
            if (page.howto_steps && page.howto_steps.length > 0) setSteps(page.howto_steps);
            if (page.features && page.features.length > 0) setFeatures(page.features);
          }
          // Fetch FAQs for this slug + global
          const pageFaqs = data.faqs?.filter(
            (f: any) => f.page_slug === slug || (f.is_global && !f.page_slug)
          );
          if (pageFaqs && pageFaqs.length > 0) {
            setFaqs(pageFaqs);
          }
        }
      } catch {
        // Fallback to initial props
      }
    };

    fetchLiveConfig();
  }, [slug]);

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
            "Account authentication is required to access this media. The platform has restricted anonymous public viewing.",
          helpUrl: apiErr.help_url || "/how-to-export-cookies",
          localDownloadUrl: apiErr.local_download_url || "/local-download",
        });
      } else {
        setErrorMessage(err.message || "Failed to extract media.");
      }
    } finally {
      setIsLoading(false);
    }
  };

  const otherPages = [
    { name: "YouTube Downloader", slug: "youtube-video-downloader", desc: "1080p MP4 & MP3" },
    { name: "YouTube Shorts", slug: "youtube-shorts-downloader", desc: "Vertical HD Clips" },
    { name: "YouTube to MP3", slug: "youtube-to-mp3", desc: "High-Fidelity Audio" },
    { name: "TikTok Saver", slug: "tiktok-video-downloader", desc: "No Watermark HD" },
    { name: "Instagram Reels", slug: "instagram-reels-downloader", desc: "Save 1080p Reels" },
    { name: "Pinterest Downloader", slug: "pinterest-video-downloader", desc: "Save Video Pins" },
    { name: "Facebook Downloader", slug: "facebook-video-downloader", desc: "FB Watch & Reels" },
    { name: "Twitter (X) Downloader", slug: "twitter-video-downloader", desc: "Save Tweets & GIFs" },
  ].filter((p) => p.slug !== slug);

  // Structured Data JSON-LD
  const webAppSchema = {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: title,
    url: `${siteConfig.url}/${slug}`,
    description: subtitle,
    applicationCategory: "MultimediaApplication",
    operatingSystem: "All",
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: "USD",
    },
  };

  const faqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((f) => ({
      "@type": "Question",
      name: f.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: f.answer,
      },
    })),
  };

  const howToSchema = {
    "@context": "https://schema.org",
    "@type": "HowTo",
    name: `How to Download using ${badge}`,
    description: subtitle,
    step: steps.map((s, idx) => ({
      "@type": "HowToStep",
      position: idx + 1,
      name: s.title,
      text: s.description,
    })),
  };

  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: "Home",
        item: `${siteConfig.url}/`,
      },
      {
        "@type": "ListItem",
        position: 2,
        name: badge,
        item: `${siteConfig.url}/${slug}`,
      },
    ],
  };

  return (
    <div className="min-h-screen flex flex-col justify-between">
      {/* JSON-LD Script Injections */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(webAppSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(howToSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />

      <main className="max-w-content mx-auto px-4 sm:px-6 pt-12 sm:pt-16 pb-20 w-full">
        {/* Top Header Ad Slot */}
        <AdSlot id="header" />

        {/* Hero Section */}
        <div className="text-center space-y-4 mb-8 max-w-hero mx-auto">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-pill text-xs font-medium bg-surface border border-border text-muted">
            <Sparkles className="w-3.5 h-3.5 text-accent" strokeWidth={1.5} />
            <span>{badge}</span>
          </div>

          <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-text leading-tight">
            {title}
          </h1>

          <p className="text-sm sm:text-base text-muted max-w-xl mx-auto leading-relaxed">
            {subtitle}
          </p>
        </div>

        {/* Input Bar */}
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

        {/* Platform Badges */}
        <PlatformBadges currentUrl={url} />

        {/* Authentication Card */}
        {authError && !isLoading && (
          <div className="w-full max-w-hero mx-auto mt-6 p-6 rounded-card border border-amber-300 dark:border-amber-800/60 bg-amber-50/50 dark:bg-amber-950/20">
            <div className="flex items-start gap-3.5">
              <div className="p-2 rounded-card bg-amber-100 dark:bg-amber-900/60 text-amber-700 dark:text-amber-400 shrink-0">
                <Lock className="w-5 h-5" strokeWidth={1.5} />
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="text-sm sm:text-base font-bold text-amber-900 dark:text-amber-200">
                  Authentication Required
                </h3>
                <p className="text-xs sm:text-sm text-amber-800/90 dark:text-amber-300/90 mt-1">
                  {authError.message}
                </p>
                <div className="mt-4 flex gap-3">
                  <Link
                    href={authError.helpUrl}
                    className="text-xs font-semibold text-accent hover:underline"
                  >
                    How to Export Cookies Guide →
                  </Link>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Results */}
        {isLoading && <SkeletonLoader />}
        {media && !isLoading && (
          <div className="mt-6">
            <AdSlot id="above_formats" />
            <ResultCard
              media={media}
              onReset={() => {
                setMedia(null);
                setUrl("");
              }}
            />
          </div>
        )}

        {/* How-To Steps (Numbered Circles 1, 2, 3) */}
        <section className="mt-20 pt-12 border-t border-border">
          <div className="text-center mb-10">
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-text">
              How to download in 3 steps
            </h2>
            <p className="text-xs sm:text-sm text-muted mt-1">
              Save any {badge} video directly to your device.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-4xl mx-auto">
            {steps.map((step, idx) => (
              <div
                key={idx}
                className="flex flex-col items-center text-center space-y-3"
              >
                <div className="w-10 h-10 rounded-full border border-border bg-surface text-accent font-bold text-sm flex items-center justify-center">
                  {idx + 1}
                </div>
                <h3 className="font-semibold text-sm sm:text-base text-text">
                  {step.title}
                </h3>
                <p className="text-xs text-muted leading-relaxed max-w-xs">
                  {step.description}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Feature Grid */}
        {features.length > 0 && (
          <section className="mt-16 pt-12 border-t border-border">
            <div className="text-center mb-10">
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-text">
                Key Features for {badge}
              </h2>
              <p className="text-xs sm:text-sm text-muted mt-1">
                Optimized downloading with synced audio and high resolutions.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {features.map((feat, idx) => (
                <div
                  key={idx}
                  className="p-5 rounded-card bg-surface border border-border space-y-2.5"
                >
                  <div className="w-8 h-8 rounded-card bg-bg border border-border flex items-center justify-center text-accent">
                    <Sparkles className="w-4 h-4" strokeWidth={1.5} />
                  </div>
                  <h3 className="font-semibold text-sm sm:text-base text-text">{feat.title}</h3>
                  <p className="text-xs text-muted leading-relaxed">{feat.description}</p>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* FAQ Accordion */}
        <section className="mt-16 pt-12 border-t border-border max-w-hero mx-auto">
          <div className="text-center mb-8">
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-text">
              Frequently Asked Questions
            </h2>
            <p className="text-xs sm:text-sm text-muted mt-1">
              Answers regarding {badge} downloads and file formats.
            </p>
          </div>

          <div className="space-y-2.5">
            {faqs.map((faq, index) => {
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

        {/* Cross-Link "Other Downloaders" Grid */}
        <section className="mt-16 pt-12 border-t border-border">
          <div className="text-center mb-8">
            <h2 className="text-xl sm:text-2xl font-bold text-text">
              Other Media Downloaders
            </h2>
            <p className="text-xs sm:text-sm text-muted mt-1">
              Explore our full suite of fast, free video and audio extraction tools.
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5">
            {otherPages.map((item) => (
              <Link
                key={item.slug}
                href={`/${item.slug}`}
                className="p-4 rounded-card bg-surface border border-border hover:border-accent transition-colors duration-150 group"
              >
                <span className="font-semibold text-xs sm:text-sm text-text group-hover:text-accent transition-colors block">
                  {item.name}
                </span>
                <span className="text-xs text-muted block mt-1">{item.desc}</span>
              </Link>
            ))}
          </div>
        </section>

        {/* Footer Ad Slot */}
        <AdSlot id="footer" />
      </main>

      <Toast message={errorMessage} onClose={() => setErrorMessage(null)} />
    </div>
  );
}
