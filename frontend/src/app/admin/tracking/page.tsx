"use client";

import { useState, useEffect } from "react";
import {
  BarChart3,
  Save,
  ShieldAlert,
  Cookie,
  AlertTriangle,
  Loader2,
  X,
  Lock,
} from "lucide-react";
import { adminFetch } from "@/lib/adminApi";

export default function AdminTrackingPage() {
  const [ga4Id, setGa4Id] = useState("");
  const [gtmId, setGtmId] = useState("");
  const [pixelId, setPixelId] = useState("");
  const [clarityId, setClarityId] = useState("");
  const [headScript, setHeadScript] = useState("");
  const [bodyScript, setBodyScript] = useState("");
  const [cookieConsent, setCookieConsent] = useState(true);
  const [dntEnabled, setDntEnabled] = useState(true);

  const [eventStats, setEventStats] = useState<any>({});
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [showWarningModal, setShowWarningModal] = useState(false);
  const [notification, setNotification] = useState<{ type: "success" | "error"; message: string } | null>(null);

  const loadTracking = async () => {
    setIsLoading(true);
    try {
      const res = await adminFetch("/api/admin/tracking");
      if (!res.ok) throw new Error("Failed to load tracking settings");
      const data = await res.json();
      const s = data.settings || {};
      setGa4Id(s.ga4_id || "");
      setGtmId(s.gtm_id || "");
      setPixelId(s.meta_pixel_id || "");
      setClarityId(s.clarity_id || "");
      setHeadScript(s.custom_head_script || "");
      setBodyScript(s.custom_body_script || "");
      setCookieConsent(s.cookie_consent_enabled ?? true);
      setDntEnabled(s.do_not_track_enabled ?? true);
      setEventStats(data.event_stats_30d || {});
    } catch (err: any) {
      setNotification({ type: "error", message: err.message });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadTracking();
  }, []);

  const handlePreSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (headScript.trim() || bodyScript.trim()) {
      setShowWarningModal(true);
    } else {
      executeSave();
    }
  };

  const executeSave = async () => {
    setShowWarningModal(false);
    setIsSaving(true);
    setNotification(null);
    try {
      const res = await adminFetch("/api/admin/tracking", {
        method: "PUT",
        body: JSON.stringify({
          ga4_id: ga4Id.trim() || null,
          gtm_id: gtmId.trim() || null,
          meta_pixel_id: pixelId.trim() || null,
          clarity_id: clarityId.trim() || null,
          custom_head_script: headScript.trim() || null,
          custom_body_script: bodyScript.trim() || null,
          cookie_consent_enabled: cookieConsent,
          do_not_track_enabled: dntEnabled,
        }),
      });

      if (!res.ok) throw new Error("Failed to update tracking settings");
      setNotification({ type: "success", message: "Tracking and custom scripts updated successfully!" });
    } catch (err: any) {
      setNotification({ type: "error", message: err.message });
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20 text-zinc-400 gap-3">
        <Loader2 className="w-5 h-5 animate-spin text-indigo-500" />
        <span className="text-sm">Loading analytics & scripts...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black tracking-tight text-white">Tracking & Script Management</h1>
        <p className="text-xs sm:text-sm text-zinc-400 mt-1">
          Configure analytics providers, inject custom head/body tags, and manage GDPR cookie consent.
        </p>
      </div>

      {notification && (
        <div
          className={`p-4 rounded-2xl flex items-center justify-between text-xs font-semibold ${
            notification.type === "success"
              ? "bg-emerald-950/40 text-emerald-300 border border-emerald-800/50"
              : "bg-red-950/40 text-red-300 border border-red-800/50"
          }`}
        >
          <span>{notification.message}</span>
          <button onClick={() => setNotification(null)} className="text-zinc-400 hover:text-white">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* First-Party Analytics Stats Cards */}
      <div className="p-6 rounded-3xl bg-zinc-900 border border-zinc-800 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-white flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-indigo-400" />
            <span>30-Day First-Party Privacy-Preserving Event Metrics</span>
          </h2>
          <span className="text-[11px] font-mono text-zinc-500">Zero PII • Local SQLite Storage</span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="p-4 rounded-2xl bg-zinc-950 border border-zinc-800/80">
            <span className="text-xs text-zinc-400 block">Page Views</span>
            <span className="text-xl font-black text-white mt-1 block">{eventStats.page_view || 0}</span>
          </div>
          <div className="p-4 rounded-2xl bg-zinc-950 border border-zinc-800/80">
            <span className="text-xs text-zinc-400 block">Download Clicks</span>
            <span className="text-xl font-black text-indigo-400 mt-1 block">{eventStats.download_click || 0}</span>
          </div>
          <div className="p-4 rounded-2xl bg-zinc-950 border border-zinc-800/80">
            <span className="text-xs text-zinc-400 block">Successful Downloads</span>
            <span className="text-xl font-black text-emerald-400 mt-1 block">{eventStats.download_success || 0}</span>
          </div>
          <div className="p-4 rounded-2xl bg-zinc-950 border border-zinc-800/80">
            <span className="text-xs text-zinc-400 block">Errors Blocked</span>
            <span className="text-xl font-black text-amber-400 mt-1 block">{eventStats.download_error || 0}</span>
          </div>
        </div>
      </div>

      <form onSubmit={handlePreSave} className="space-y-6">
        {/* Third Party IDs */}
        <div className="p-6 rounded-3xl bg-zinc-900 border border-zinc-800 space-y-4">
          <h2 className="text-base font-bold text-white">Third-Party Analytics IDs</h2>
          <p className="text-xs text-zinc-400">
            IDs will be rendered on public pages only when cookie consent is accepted (or if consent is disabled).
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-zinc-300">Google Analytics 4 Measurement ID</label>
              <input
                type="text"
                value={ga4Id}
                onChange={(e) => setGa4Id(e.target.value)}
                placeholder="G-XXXXXXXXXX"
                className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-800 border border-zinc-700 text-sm text-white focus:outline-none focus:border-indigo-500 font-mono text-xs"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-zinc-300">Google Tag Manager Container ID</label>
              <input
                type="text"
                value={gtmId}
                onChange={(e) => setGtmId(e.target.value)}
                placeholder="GTM-XXXXXXX"
                className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-800 border border-zinc-700 text-sm text-white focus:outline-none focus:border-indigo-500 font-mono text-xs"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-zinc-300">Meta (Facebook) Pixel ID</label>
              <input
                type="text"
                value={pixelId}
                onChange={(e) => setPixelId(e.target.value)}
                placeholder="123456789012345"
                className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-800 border border-zinc-700 text-sm text-white focus:outline-none focus:border-indigo-500 font-mono text-xs"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-zinc-300">Microsoft Clarity Project ID</label>
              <input
                type="text"
                value={clarityId}
                onChange={(e) => setClarityId(e.target.value)}
                placeholder="abcdef1234"
                className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-800 border border-zinc-700 text-sm text-white focus:outline-none focus:border-indigo-500 font-mono text-xs"
              />
            </div>
          </div>
        </div>

        {/* Custom Head & Body Code */}
        <div className="p-6 rounded-3xl bg-zinc-900 border border-zinc-800 space-y-4">
          <div className="flex items-center gap-2 text-amber-400">
            <ShieldAlert className="w-5 h-5 shrink-0" />
            <h2 className="text-base font-bold text-white">Custom HTML & Scripts Injection</h2>
          </div>
          <p className="text-xs text-zinc-400">
            Insert custom verification meta tags (Search Console, Bing), conversion snippets, or custom styling.
          </p>

          <div className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-zinc-300">Custom Head Code (Inside &lt;head&gt;)</label>
              <textarea
                rows={5}
                value={headScript}
                onChange={(e) => setHeadScript(e.target.value)}
                placeholder="<meta name='google-site-verification' content='...' />"
                className="w-full p-4 rounded-2xl bg-zinc-950 border border-zinc-800 font-mono text-xs text-zinc-200 focus:outline-none focus:border-indigo-500 leading-relaxed"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-zinc-300">Custom Body Code (Before &lt;/body&gt;)</label>
              <textarea
                rows={4}
                value={bodyScript}
                onChange={(e) => setBodyScript(e.target.value)}
                placeholder="<!-- Custom chat widget or affiliate script -->"
                className="w-full p-4 rounded-2xl bg-zinc-950 border border-zinc-800 font-mono text-xs text-zinc-200 focus:outline-none focus:border-indigo-500 leading-relaxed"
              />
            </div>
          </div>
        </div>

        {/* Consent & Privacy Toggles */}
        <div className="p-6 rounded-3xl bg-zinc-900 border border-zinc-800 space-y-4">
          <h2 className="text-base font-bold text-white flex items-center gap-2">
            <Cookie className="w-4 h-4 text-indigo-400" />
            <span>Privacy & Consent Controls</span>
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="p-4 rounded-2xl bg-zinc-800/40 border border-zinc-800 flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={cookieConsent}
                onChange={(e) => setCookieConsent(e.target.checked)}
                className="w-4 h-4 rounded text-indigo-600 focus:ring-0 bg-zinc-800 border-zinc-700 mt-0.5"
              />
              <div>
                <span className="text-xs font-bold text-white block">Cookie Consent Banner</span>
                <span className="text-[11px] text-zinc-400 block mt-0.5">
                  Display an opt-in consent bar before loading marketing cookies and third-party trackers.
                </span>
              </div>
            </label>

            <label className="p-4 rounded-2xl bg-zinc-800/40 border border-zinc-800 flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={dntEnabled}
                onChange={(e) => setDntEnabled(e.target.checked)}
                className="w-4 h-4 rounded text-indigo-600 focus:ring-0 bg-zinc-800 border-zinc-700 mt-0.5"
              />
              <div>
                <span className="text-xs font-bold text-white block">Respect Do Not Track (DNT)</span>
                <span className="text-[11px] text-zinc-400 block mt-0.5">
                  Automatically suppress third-party tracking if browser sends DNT/Global Privacy Control header.
                </span>
              </div>
            </label>
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={isSaving}
            className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white shadow-lg shadow-indigo-600/30 transition-all flex items-center gap-2 disabled:opacity-50"
          >
            {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            <span>Save Tracking Configuration</span>
          </button>
        </div>
      </form>

      {/* Security Warning Modal */}
      {showWarningModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-3xl bg-zinc-900 border border-zinc-800 p-6 space-y-6 shadow-2xl animate-in fade-in zoom-in-95">
            <div className="flex items-center gap-3 text-amber-400">
              <div className="w-10 h-10 rounded-2xl bg-amber-950/60 border border-amber-800/60 flex items-center justify-center">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-white">Security Confirmation</h3>
                <span className="text-xs text-amber-400 font-medium">Custom scripts execute with full privileges</span>
              </div>
            </div>

            <p className="text-xs text-zinc-300 leading-relaxed">
              Custom JavaScript in the head or body executes in the visitor's browser context with full access to the DOM.
              Please confirm that you trust the snippet sources.
            </p>

            <div className="flex items-center justify-end gap-3 pt-4 border-t border-zinc-800">
              <button
                type="button"
                onClick={() => setShowWarningModal(false)}
                className="px-4 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-xs font-semibold text-zinc-300 transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={executeSave}
                className="px-5 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-xs font-semibold text-white shadow-lg shadow-amber-600/30 transition-all"
              >
                I Understand, Save Scripts
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
