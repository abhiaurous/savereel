"use client";

import { useState, useEffect } from "react";
import {
  Megaphone,
  Save,
  Power,
  Sliders,
  Monitor,
  Smartphone,
  ShieldCheck,
  AlertCircle,
  Loader2,
  X,
  Check,
} from "lucide-react";
import { adminFetch } from "@/lib/adminApi";

interface AdSlot {
  id: string;
  name: string;
  is_enabled: boolean;
  code_snippet: string;
  device_targeting: string;
  page_targeting: string;
  min_height_px: number;
}

export default function AdminAdsManager() {
  const [slots, setSlots] = useState<AdSlot[]>([]);
  const [masterSwitch, setMasterSwitch] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [editingSlot, setEditingSlot] = useState<AdSlot | null>(null);
  const [notification, setNotification] = useState<{ type: "success" | "error"; message: string } | null>(null);

  const loadAds = async () => {
    setIsLoading(true);
    try {
      const res = await adminFetch("/api/admin/ads");
      if (!res.ok) throw new Error("Failed to load ad slots");
      const data = await res.json();
      setSlots(data.slots || []);
      setMasterSwitch(data.master_switch || false);
    } catch (err: any) {
      setNotification({ type: "error", message: err.message });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadAds();
  }, []);

  const handleMasterToggle = async () => {
    const nextState = !masterSwitch;
    try {
      const res = await adminFetch("/api/admin/ads/master-toggle", {
        method: "PUT",
        body: JSON.stringify({ all_enabled: nextState }),
      });
      if (!res.ok) throw new Error("Failed to toggle master ads switch");
      setMasterSwitch(nextState);
      setNotification({
        type: "success",
        message: nextState ? "Master Ads enabled. All slots active." : "Master Ads disabled. All ads turned off.",
      });
      await loadAds();
    } catch (err: any) {
      setNotification({ type: "error", message: err.message });
    }
  };

  const handleSaveSlot = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSlot) return;

    setIsSaving(true);
    setNotification(null);
    try {
      const res = await adminFetch(`/api/admin/ads/${editingSlot.id}`, {
        method: "PUT",
        body: JSON.stringify(editingSlot),
      });

      if (!res.ok) throw new Error("Failed to update ad slot");
      setNotification({ type: "success", message: `Ad slot '${editingSlot.name}' updated!` });
      setEditingSlot(null);
      await loadAds();
    } catch (err: any) {
      setNotification({ type: "error", message: err.message });
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20 text-muted gap-3">
        <Loader2 className="w-5 h-5 animate-spin text-indigo-500" />
        <span className="text-sm">Loading ad slots...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black tracking-tight text-text">Ad Slots & Monetization</h1>
          <p className="text-xs sm:text-sm text-muted mt-1">
            Manage banner placements, device targeting, and layout shift (CLS) reservation heights.
          </p>
        </div>

        {/* Master ON/OFF Switch */}
        <div className="flex items-center gap-3 p-2 px-3 rounded-2xl bg-surface border border-border w-fit">
          <span className="text-xs font-semibold text-text">Master Ads Switch:</span>
          <button
            onClick={handleMasterToggle}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
              masterSwitch
                ? "bg-emerald-600 text-white shadow-md shadow-emerald-600/30"
                : "bg-bg text-muted hover:text-text"
            }`}
          >
            <Power className="w-3.5 h-3.5" />
            <span>{masterSwitch ? "ALL ADS ON" : "ALL ADS OFF"}</span>
          </button>
        </div>
      </div>

      {notification && (
        <div
          className={`p-4 rounded-2xl flex items-center justify-between text-xs font-semibold ${
            notification.type === "success"
              ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20"
              : "bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20"
          }`}
        >
          <span>{notification.message}</span>
          <button onClick={() => setNotification(null)} className="text-muted hover:text-text">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* CLS Guarantee Notice */}
      <div className="p-4 rounded-2xl bg-indigo-950/20 border border-indigo-800/40 flex items-start gap-3">
        <ShieldCheck className="w-5 h-5 text-indigo-400 shrink-0 mt-0.5" />
        <p className="text-xs text-indigo-200/90 leading-relaxed">
          <strong>Cumulative Layout Shift (CLS) Protection:</strong> When enabled, every ad slot reserves its fixed{" "}
          <code className="font-mono text-indigo-300 bg-indigo-950/60 px-1 py-0.5 rounded">min-height</code> space
          prior to ad loading, ensuring that Core Web Vitals remain at 100% without layout jumps.
        </p>
      </div>

      {/* Slots Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {slots.map((slot) => (
          <div
            key={slot.id}
            className="p-6 rounded-3xl bg-surface border border-border space-y-4 flex flex-col justify-between"
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-mono uppercase tracking-wider text-indigo-400">
                  Slot #{slot.id}
                </span>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                    slot.is_enabled
                      ? "bg-emerald-950/60 text-emerald-400 border border-emerald-800/50"
                      : "bg-bg text-muted"
                  }`}
                >
                  {slot.is_enabled ? "Active" : "Disabled"}
                </span>
              </div>

              <div>
                <h3 className="text-base font-bold text-text">{slot.name}</h3>
                <div className="flex items-center gap-3 text-xs text-muted mt-1">
                  <span>Target: {slot.device_targeting}</span>
                  <span>•</span>
                  <span>Min Height: {slot.min_height_px}px</span>
                </div>
              </div>

              {/* Code preview snippet */}
              <div className="p-3 rounded-xl bg-bg border border-border/80 font-mono text-[11px] text-muted max-h-24 overflow-hidden truncate">
                {slot.code_snippet || "<!-- Empty snippet -->"}
              </div>
            </div>

            <button
              onClick={() => setEditingSlot({ ...slot })}
              className="w-full py-2 px-3 rounded-xl bg-bg hover:bg-border/40 text-xs font-semibold text-text transition-colors flex items-center justify-center gap-1.5"
            >
              <Sliders className="w-3.5 h-3.5" />
              <span>Configure Placement</span>
            </button>
          </div>
        ))}
      </div>

      {/* Edit Slot Modal */}
      {editingSlot && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-2xl rounded-3xl bg-surface border border-border p-6 space-y-6 shadow-2xl animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between pb-4 border-b border-border">
              <h2 className="text-lg font-bold text-text">Configure Slot: {editingSlot.name}</h2>
              <button
                onClick={() => setEditingSlot(null)}
                className="p-1.5 rounded-xl bg-bg text-muted hover:text-text"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveSlot} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-text">Slot Display Name</label>
                <input
                  type="text"
                  value={editingSlot.name}
                  onChange={(e) => setEditingSlot({ ...editingSlot, name: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-bg border border-border text-sm text-text focus:outline-none focus:border-indigo-500"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-text">Device Targeting</label>
                  <select
                    value={editingSlot.device_targeting}
                    onChange={(e) => setEditingSlot({ ...editingSlot, device_targeting: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-bg border border-border text-sm text-text focus:outline-none focus:border-indigo-500"
                  >
                    <option value="all">All Devices (Desktop & Mobile)</option>
                    <option value="desktop">Desktop Only</option>
                    <option value="mobile">Mobile Only</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-text">CLS Min Height (Pixels)</label>
                  <input
                    type="number"
                    min={50}
                    max={1000}
                    value={editingSlot.min_height_px}
                    onChange={(e) => setEditingSlot({ ...editingSlot, min_height_px: parseInt(e.target.value) || 90 })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-bg border border-border text-sm text-text focus:outline-none focus:border-indigo-500 font-mono"
                    required
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-text">Ad Tag or HTML/JS Code Snippet</label>
                <textarea
                  rows={6}
                  value={editingSlot.code_snippet}
                  onChange={(e) => setEditingSlot({ ...editingSlot, code_snippet: e.target.value })}
                  placeholder="<!-- Paste Google AdSense, Mediavine, or custom banner tag -->"
                  className="w-full p-4 rounded-2xl bg-bg border border-border font-mono text-xs text-text focus:outline-none focus:border-indigo-500 leading-relaxed"
                />
              </div>

              <label className="p-4 rounded-2xl bg-bg/40 border border-border flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={editingSlot.is_enabled}
                  onChange={(e) => setEditingSlot({ ...editingSlot, is_enabled: e.target.checked })}
                  className="w-4 h-4 rounded text-indigo-600 focus:ring-0 bg-bg border-border"
                />
                <div>
                  <span className="text-xs font-semibold text-text block">Slot Enabled</span>
                  <span className="text-[11px] text-muted block">Render this placement on targeted public pages</span>
                </div>
              </label>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-border">
                <button
                  type="button"
                  onClick={() => setEditingSlot(null)}
                  className="px-4 py-2.5 rounded-xl bg-bg hover:bg-border/40 text-xs font-semibold text-text transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white shadow-lg shadow-indigo-600/30 transition-all flex items-center gap-2 disabled:opacity-50"
                >
                  {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                  <span>Save Placement</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
