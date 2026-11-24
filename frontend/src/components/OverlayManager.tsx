"use client";

import { useState, useEffect, useCallback } from "react";
import { usePathname } from "next/navigation";
import { X } from "lucide-react";

interface OverlayItem {
  id: string;
  name: string;
  overlay_type: "modal" | "interstitial" | "sticky_bar" | "exit_intent";
  is_enabled: boolean;
  content_html: string;
  trigger_type: "immediate" | "delay" | "exit_intent" | "on_download";
  delay_sec: number;
  frequency_cap_hours: number;
  device_targeting: "all" | "desktop" | "mobile";
  page_targeting: string;
  close_delay_sec: number;
}

export function OverlayManager() {
  const pathname = usePathname();
  const [activeOverlay, setActiveOverlay] = useState<OverlayItem | null>(null);
  const [closeCountdown, setCloseCountdown] = useState<number>(0);
  const [canClose, setCanClose] = useState<boolean>(true);

  const isAdmin = pathname?.startsWith("/admin");

  const closeOverlay = useCallback(() => {
    if (!canClose) return;
    if (activeOverlay) {
      // Record frequency cap timestamp in localStorage
      try {
        localStorage.setItem(
          `savereel_overlay_${activeOverlay.id}_last_shown`,
          Date.now().toString()
        );
      } catch {
        // Safe fail
      }
    }
    setActiveOverlay(null);
  }, [activeOverlay, canClose]);

  // ESC key listener to dismiss
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && activeOverlay && canClose) {
        closeOverlay();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [activeOverlay, canClose, closeOverlay]);

  useEffect(() => {
    if (isAdmin) return;

    const checkOverlays = async () => {
      try {
        const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000";
        const res = await fetch(`${API_BASE}/api/public/config`);
        if (!res.ok) return;

        const data = await res.json();
        const overlays: OverlayItem[] = data.overlays || [];
        const isMobile = window.innerWidth < 768;
        const currentSlug = pathname === "/" ? "home" : pathname.replace("/", "");

        for (const ov of overlays) {
          if (!ov.is_enabled) continue;

          // Device targeting check
          if (ov.device_targeting === "desktop" && isMobile) continue;
          if (ov.device_targeting === "mobile" && !isMobile) continue;

          // Page targeting check
          if (ov.page_targeting && ov.page_targeting !== "all") {
            const pages = ov.page_targeting.split(",").map((p) => p.trim());
            if (!pages.includes(currentSlug)) continue;
          }

          // Frequency cap check
          const lastShownStr = localStorage.getItem(`savereel_overlay_${ov.id}_last_shown`) || localStorage.getItem(`mediasaver_overlay_${ov.id}_last_shown`);
          if (lastShownStr) {
            const lastShown = parseInt(lastShownStr, 10);
            const capMs = (ov.frequency_cap_hours || 24) * 3600 * 1000;
            if (Date.now() - lastShown < capMs) {
              continue; // Frequency cap active, skip
            }
          }

          // Trigger configuration
          const triggerOverlay = () => {
            const delay = Math.min(5, Math.max(0, ov.close_delay_sec || 0));
            setCloseCountdown(delay);
            setCanClose(delay === 0);
            setActiveOverlay(ov);

            if (delay > 0) {
              let remaining = delay;
              const timer = setInterval(() => {
                remaining -= 1;
                setCloseCountdown(remaining);
                if (remaining <= 0) {
                  setCanClose(true);
                  clearInterval(timer);
                }
              }, 1000);
            }
          };

          if (ov.trigger_type === "immediate") {
            triggerOverlay();
            break;
          } else if (ov.trigger_type === "delay") {
            const timer = setTimeout(triggerOverlay, (ov.delay_sec || 3) * 1000);
            return () => clearTimeout(timer);
          } else if (ov.trigger_type === "exit_intent" && !isMobile) {
            const handleMouseLeave = (e: MouseEvent) => {
              if (e.clientY <= 0) {
                triggerOverlay();
                window.removeEventListener("mouseleave", handleMouseLeave);
              }
            };
            window.addEventListener("mouseleave", handleMouseLeave);
            return () => window.removeEventListener("mouseleave", handleMouseLeave);
          }
        }
      } catch {
        // Safe fail
      }
    };

    checkOverlays();
  }, [pathname, isAdmin]);

  if (isAdmin || !activeOverlay) return null;

  // Sticky bottom bar layout
  if (activeOverlay.overlay_type === "sticky_bar") {
    return (
      <div className="fixed bottom-0 inset-x-0 z-50 p-3.5 bg-surface border-t border-border text-text shadow-sm animate-in slide-in-from-bottom duration-150 flex items-center justify-between gap-4">
        <div
          className="flex-1 min-w-0"
          dangerouslySetInnerHTML={{ __html: activeOverlay.content_html }}
        />
        <button
          onClick={closeOverlay}
          disabled={!canClose}
          aria-label="Close"
          className="p-1.5 rounded-card bg-bg hover:bg-border/40 border border-border text-muted hover:text-text transition-colors disabled:opacity-40 shrink-0"
        >
          {closeCountdown > 0 ? (
            <span className="text-xs font-mono px-1">{closeCountdown}s</span>
          ) : (
            <X className="w-4 h-4" strokeWidth={1.5} />
          )}
        </button>
      </div>
    );
  }

  // Modal / Interstitial / Exit-Intent layout
  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4 animate-in fade-in duration-150"
    >
      <div className="relative w-full max-w-lg rounded-card bg-surface border border-border p-6 shadow-sm animate-in zoom-in-95 duration-150 text-text">
        {/* Close Button */}
        <button
          onClick={closeOverlay}
          disabled={!canClose}
          aria-label="Close"
          className="absolute right-4 top-4 p-1.5 rounded-card bg-bg hover:bg-border/40 border border-border text-muted hover:text-text transition-colors disabled:opacity-40 flex items-center gap-1"
        >
          {closeCountdown > 0 ? (
            <span className="text-xs font-mono font-medium text-muted">Wait {closeCountdown}s</span>
          ) : (
            <X className="w-4 h-4" strokeWidth={1.5} />
          )}
        </button>

        <div dangerouslySetInnerHTML={{ __html: activeOverlay.content_html }} />
      </div>
    </div>
  );
}
