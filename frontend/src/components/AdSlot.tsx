"use client";

import { useState, useEffect } from "react";
import { usePathname } from "next/navigation";

interface AdSlotProps {
  id: "header" | "below_input" | "above_formats" | "footer" | "sidebar";
  className?: string;
}

export function AdSlot({ id, className = "" }: AdSlotProps) {
  const pathname = usePathname();
  const [slotConfig, setSlotConfig] = useState<any>(null);
  const [isClient, setIsClient] = useState(false);

  // Never load ads in admin panel
  const isAdmin = pathname?.startsWith("/admin");

  useEffect(() => {
    setIsClient(true);
    if (isAdmin) return;

    // Fetch active public config from memory / endpoint
    const fetchConfig = async () => {
      try {
        const API_BASE = process.env.NEXT_PUBLIC_API_URL || "";
        const res = await fetch(`${API_BASE}/api/public/config`);
        if (res.ok) {
          const data = await res.json();
          const slot = data.ad_slots?.[id];
          if (slot && slot.is_enabled) {
            // Check device targeting
            const isMobile = window.innerWidth < 768;
            if (slot.device_targeting === "desktop" && isMobile) return;
            if (slot.device_targeting === "mobile" && !isMobile) return;

            // Check page targeting
            if (slot.page_targeting && slot.page_targeting !== "all") {
              const allowedPages = slot.page_targeting.split(",").map((p: string) => p.trim());
              const currentSlug = pathname === "/" ? "home" : pathname.replace("/", "");
              if (!allowedPages.includes(currentSlug)) return;
            }

            setSlotConfig(slot);
          }
        }
      } catch {
        // Safe silent fail
      }
    };

    fetchConfig();
  }, [id, pathname, isAdmin]);

  if (isAdmin || !isClient || !slotConfig || !slotConfig.is_enabled) {
    return null;
  }

  const minHeight = slotConfig.min_height_px || 90;

  return (
    <aside
      aria-label="Advertisement"
      className={`w-full flex flex-col items-center justify-center my-6 overflow-hidden rounded-card border border-border/60 bg-surface/50 p-2 ${className}`}
      style={{ minHeight: `${minHeight}px` }}
    >
      <span className="text-[10px] uppercase tracking-wider text-muted mb-1 select-none">
        Advertisement
      </span>
      <div
        className="w-full h-full flex items-center justify-center"
        dangerouslySetInnerHTML={{ __html: slotConfig.code_snippet }}
      />
    </aside>
  );
}
