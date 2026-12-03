"use client";

import { useState, useEffect } from "react";
import {
  Layers,
  Save,
  Sliders,
  Eye,
  Clock,
  Shield,
  Loader2,
  X,
  Play,
} from "lucide-react";
import { adminFetch } from "@/lib/adminApi";

interface OverlaySetting {
  id: string;
  name: string;
  overlay_type: string;
  is_enabled: boolean;
  content_html: string;
  trigger_type: string;
  delay_sec: number;
  frequency_cap_hours: number;
  device_targeting: string;
  page_targeting: string;
  close_delay_sec: number;
}

export default function AdminOverlaysPage() {
  const [overlays, setOverlays] = useState<OverlaySetting[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [editingOverlay, setEditingOverlay] = useState<OverlaySetting | null>(null);
  const [previewHtml, setPreviewHtml] = useState<string | null>(null);
  const [notification, setNotification] = useState<{ type: "success" | "error"; message: string } | null>(null);

  const loadOverlays = async () => {
    setIsLoading(true);
    try {
      const res = await adminFetch("/api/admin/overlays");
      if (!res.ok) throw new Error("Failed to load overlays");
      const data = await res.json();
      setOverlays(data || []);
    } catch (err: any) {
      setNotification({ type: "error", message: err.message });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadOverlays();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingOverlay) return;

    // Enforce prompt constraint: close delay must be <= 5s
    const sanitizedOverlay = {
      ...editingOverlay,
      close_delay_sec: Math.min(5, Math.max(0, editingOverlay.close_delay_sec)),
    };

    setIsSaving(true);
    setNotification(null);
    try {
      const res = await adminFetch(`/api/admin/overlays/${sanitizedOverlay.id}`, {
        method: "PUT",
        body: JSON.stringify(sanitizedOverlay),
      });

      if (!res.ok) throw new Error("Failed to update overlay settings");
      setNotification({ type: "success", message: `Overlay '${sanitizedOverlay.name}' updated!` });
      setEditingOverlay(null);
      await loadOverlays();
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
        <span className="text-sm">Loading overlays...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black tracking-tight text-text">Overlays & Popups</h1>
          <p className="text-xs sm:text-sm text-muted mt-1">
            Configure modals, sticky bars, exit-intent prompts, frequency caps, and dismiss timers.
          </p>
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

      {/* Safety & Frequency Cap Note */}
      <div className="p-4 rounded-2xl bg-violet-950/20 border border-violet-800/40 flex items-start gap-3">
        <Shield className="w-5 h-5 text-violet-400 shrink-0 mt-0.5" />
        <p className="text-xs text-violet-200/90 leading-relaxed">
          <strong>User Experience Safeguards:</strong> Overlays respect localStorage frequency capping (e.g. max once
          every 24 hours per user). Close button countdown delays are strictly capped at <strong>5 seconds maximum</strong>,
          and pressing the <strong>ESC key</strong> will dismiss any active popup.
        </p>
      </div>

      {/* Overlays Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {overlays.map((ov) => (
          <div
            key={ov.id}
            className="p-6 rounded-3xl bg-surface border border-border space-y-4 flex flex-col justify-between"
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-mono uppercase tracking-wider text-violet-400">
                  {ov.overlay_type}
                </span>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                    ov.is_enabled
                      ? "bg-emerald-950/60 text-emerald-400 border border-emerald-800/50"
                      : "bg-bg text-muted"
                  }`}
                >
                  {ov.is_enabled ? "Active" : "Disabled"}
                </span>
              </div>

              <div>
                <h3 className="text-base font-bold text-text">{ov.name}</h3>
                <div className="flex items-center gap-3 text-xs text-muted mt-1">
                  <span>Trigger: {ov.trigger_type}</span>
                  <span>•</span>
                  <span>Cap: {ov.frequency_cap_hours}h</span>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-bg border border-border/80 font-mono text-[11px] text-muted max-h-24 overflow-hidden truncate">
                {ov.content_html || "<!-- Empty HTML -->"}
              </div>
            </div>

            <div className="flex items-center gap-2 pt-2">
              <button
                onClick={() => setPreviewHtml(ov.content_html)}
                className="flex-1 py-2 px-3 rounded-xl bg-bg hover:bg-border/40 text-xs font-semibold text-text transition-colors flex items-center justify-center gap-1.5"
              >
                <Eye className="w-3.5 h-3.5" />
                <span>Preview</span>
              </button>

              <button
                onClick={() => setEditingOverlay({ ...ov })}
                className="flex-1 py-2 px-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white shadow-md shadow-indigo-600/20 transition-colors flex items-center justify-center gap-1.5"
              >
                <Sliders className="w-3.5 h-3.5" />
                <span>Configure</span>
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Edit Overlay Modal */}
      {editingOverlay && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-2xl rounded-3xl bg-surface border border-border p-6 space-y-6 shadow-2xl animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between pb-4 border-b border-border">
              <h2 className="text-lg font-bold text-text">Configure Overlay: {editingOverlay.name}</h2>
              <button
                onClick={() => setEditingOverlay(null)}
                className="p-1.5 rounded-xl bg-bg text-muted hover:text-text"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-text">Overlay Display Name</label>
                <input
                  type="text"
                  value={editingOverlay.name}
                  onChange={(e) => setEditingOverlay({ ...editingOverlay, name: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-bg border border-border text-sm text-text focus:outline-none focus:border-indigo-500"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-text">Trigger Mechanism</label>
                  <select
                    value={editingOverlay.trigger_type}
                    onChange={(e) => setEditingOverlay({ ...editingOverlay, trigger_type: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-bg border border-border text-sm text-text focus:outline-none focus:border-indigo-500"
                  >
                    <option value="delay">Time Delay (Seconds)</option>
                    <option value="immediate">Immediate on Page Load</option>
                    <option value="exit_intent">Exit Intent (Mouse Leaves Viewport)</option>
                    <option value="on_download">After Download Click</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-text">Delay (Seconds)</label>
                  <input
                    type="number"
                    min={0}
                    max={60}
                    value={editingOverlay.delay_sec}
                    onChange={(e) => setEditingOverlay({ ...editingOverlay, delay_sec: parseInt(e.target.value) || 0 })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-bg border border-border text-sm text-text focus:outline-none focus:border-indigo-500 font-mono"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-text">Frequency Cap (Hours)</label>
                  <input
                    type="number"
                    min={1}
                    max={720}
                    value={editingOverlay.frequency_cap_hours}
                    onChange={(e) =>
                      setEditingOverlay({ ...editingOverlay, frequency_cap_hours: parseInt(e.target.value) || 24 })
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl bg-bg border border-border text-sm text-text focus:outline-none focus:border-indigo-500 font-mono"
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-text">Close Button Delay (Max 5 Sec)</label>
                  <input
                    type="number"
                    min={0}
                    max={5}
                    value={editingOverlay.close_delay_sec}
                    onChange={(e) =>
                      setEditingOverlay({
                        ...editingOverlay,
                        close_delay_sec: Math.min(5, Math.max(0, parseInt(e.target.value) || 0)),
                      })
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl bg-bg border border-border text-sm text-text focus:outline-none focus:border-indigo-500 font-mono"
                    required
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-text">Popup HTML Content</label>
                <textarea
                  rows={5}
                  value={editingOverlay.content_html}
                  onChange={(e) => setEditingOverlay({ ...editingOverlay, content_html: e.target.value })}
                  placeholder="<div class='p-6'><h3>Your Message</h3></div>"
                  className="w-full p-4 rounded-2xl bg-bg border border-border font-mono text-xs text-text focus:outline-none focus:border-indigo-500 leading-relaxed"
                />
              </div>

              <label className="p-4 rounded-2xl bg-bg/40 border border-border flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={editingOverlay.is_enabled}
                  onChange={(e) => setEditingOverlay({ ...editingOverlay, is_enabled: e.target.checked })}
                  className="w-4 h-4 rounded text-indigo-600 focus:ring-0 bg-bg border-border"
                />
                <div>
                  <span className="text-xs font-semibold text-text block">Overlay Enabled</span>
                  <span className="text-[11px] text-muted block">Trigger this popup on targeted pages</span>
                </div>
              </label>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-border">
                <button
                  type="button"
                  onClick={() => setEditingOverlay(null)}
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
                  <span>Save Overlay Settings</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Live Preview Modal */}
      {previewHtml && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-lg rounded-3xl bg-surface border border-border p-6 shadow-2xl relative animate-in fade-in zoom-in-95">
            <button
              onClick={() => setPreviewHtml(null)}
              className="absolute right-4 top-4 p-1.5 rounded-xl bg-bg text-muted hover:text-text"
            >
              <X className="w-4 h-4" />
            </button>
            <div dangerouslySetInnerHTML={{ __html: previewHtml }} />
          </div>
        </div>
      )}
    </div>
  );
}
