"use client";

import { useState, useEffect } from "react";
import { usePathname } from "next/navigation";
import { Cookie, ShieldCheck, X } from "lucide-react";
import { siteConfig } from "@/config/site";

export function CookieConsent() {
  const pathname = usePathname();
  const [isVisible, setIsVisible] = useState(false);
  const [trackingConfig, setTrackingConfig] = useState<any>(null);

  const isAdmin = pathname?.startsWith("/admin");

  useEffect(() => {
    if (isAdmin) return;

    const checkConsent = async () => {
      try {
        const stored = localStorage.getItem("savereel_cookie_consent") || localStorage.getItem("mediasaver_cookie_consent");
        const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000";
        const res = await fetch(`${API_BASE}/api/public/config`);
        if (!res.ok) return;

        const data = await res.json();
        const t = data.tracking;
        setTrackingConfig(t);

        // Check Do Not Track header
        const dnt = navigator.doNotTrack === "1" || (window as any).doNotTrack === "1";
        if (dnt && t?.do_not_track_enabled) {
          // User asked not to be tracked, suppress banner and tracking
          return;
        }

        if (!stored && t?.cookie_consent_enabled) {
          setIsVisible(true);
        } else if (stored === "accepted") {
          // Initialize tracking scripts if accepted
          initializeScripts(t);
        }
      } catch {
        // Safe fail
      }
    };

    checkConsent();
  }, [pathname, isAdmin]);

  const initializeScripts = (config: any) => {
    if (!config) return;

    // GA4 injection
    if (config.ga4_id && !document.getElementById("ga4-script")) {
      const script = document.createElement("script");
      script.id = "ga4-script";
      script.async = true;
      script.src = `https://www.googletagmanager.com/gtag/js?id=${config.ga4_id}`;
      document.head.appendChild(script);

      const inlineScript = document.createElement("script");
      inlineScript.innerHTML = `
        window.dataLayer = window.dataLayer || [];
        function gtag(){dataLayer.push(arguments);}
        gtag('js', new Date());
        gtag('config', '${config.ga4_id}');
      `;
      document.head.appendChild(inlineScript);
    }
  };

  const handleAccept = () => {
    localStorage.setItem("savereel_cookie_consent", "accepted");
    setIsVisible(false);
    if (trackingConfig) {
      initializeScripts(trackingConfig);
    }
  };

  const handleDecline = () => {
    localStorage.setItem("savereel_cookie_consent", "declined");
    setIsVisible(false);
  };

  if (isAdmin || !isVisible) return null;

  return (
    <div
      role="region"
      aria-label="Cookie Consent Banner"
      className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-6 sm:max-w-md z-50 p-5 rounded-card bg-surface border border-border shadow-sm text-text animate-in slide-in-from-bottom duration-150 space-y-4"
    >
      <div className="flex items-start gap-3">
        <div className="p-2 rounded-card bg-bg border border-border text-accent shrink-0">
          <Cookie className="w-5 h-5" strokeWidth={1.5} />
        </div>
        <div className="space-y-1">
          <h3 className="text-sm font-semibold text-text">We Respect Your Privacy</h3>
          <p className="text-xs text-muted leading-relaxed">
            {siteConfig.name} uses cookies and anonymized telemetry to provide fast downloads and optimize platform performance.
            We never sell your data or log downloaded video files.
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 pt-1">
        <button
          onClick={handleAccept}
          className="flex-1 py-2 px-3 rounded-card bg-accent hover:bg-accent-hover text-xs font-semibold text-white transition-colors duration-150 text-center"
        >
          Accept All
        </button>
        <button
          onClick={handleDecline}
          className="flex-1 py-2 px-3 rounded-card bg-bg hover:bg-border/40 border border-border text-xs font-medium text-muted hover:text-text transition-colors duration-150 text-center"
        >
          Decline Non-Essential
        </button>
      </div>
    </div>
  );
}
