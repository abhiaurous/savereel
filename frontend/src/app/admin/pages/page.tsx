"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import {
  FileText,
  Edit,
  Eye,
  CheckCircle,
  XCircle,
  AlertTriangle,
  Loader2,
  Save,
  X,
  ExternalLink,
} from "lucide-react";
import { adminFetch } from "@/lib/adminApi";

interface PageData {
  slug: string;
  title: string;
  title_length: number;
  title_warning: boolean;
  meta_description: string;
  meta_description_length: number;
  meta_description_warning: boolean;
  h1: string;
  intro: string;
  howto_steps: any[];
  features: any[];
  is_enabled: boolean;
  noindex: boolean;
  canonical_url: string;
  updated_at: string;
}

export default function AdminPagesManager() {
  const [pages, setPages] = useState<PageData[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [editingPage, setEditingPage] = useState<PageData | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [notification, setNotification] = useState<{ type: "success" | "error"; message: string } | null>(null);

  const loadPages = async () => {
    setIsLoading(true);
    try {
      const res = await adminFetch("/api/admin/pages");
      if (!res.ok) throw new Error("Failed to load pages");
      const data = await res.json();
      setPages(data);
    } catch (err: any) {
      setNotification({ type: "error", message: err.message || "Failed to load pages" });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadPages();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPage) return;

    setIsSaving(true);
    setNotification(null);
    try {
      const res = await adminFetch(`/api/admin/pages/${editingPage.slug}`, {
        method: "PUT",
        body: JSON.stringify(editingPage),
      });

      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.detail || "Failed to save page changes");
      }

      setNotification({ type: "success", message: `Page '${editingPage.slug}' updated successfully!` });
      setEditingPage(null);
      await loadPages();
    } catch (err: any) {
      setNotification({ type: "error", message: err.message });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black tracking-tight text-text">Pages & Content</h1>
          <p className="text-xs sm:text-sm text-muted mt-1">
            Manage landing page titles, meta descriptions, headings, steps, and indexing status.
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

      {/* Pages Table */}
      {isLoading ? (
        <div className="flex items-center justify-center py-20 text-muted gap-3">
          <Loader2 className="w-5 h-5 animate-spin text-indigo-500" />
          <span className="text-sm">Loading landing pages...</span>
        </div>
      ) : (
        <div className="p-6 rounded-3xl bg-surface border border-border overflow-x-auto">
          <table className="w-full text-left text-xs text-text">
            <thead className="bg-bg/50 text-[11px] uppercase tracking-wider text-muted">
              <tr>
                <th className="py-3 px-4 rounded-l-xl">Slug & Route</th>
                <th className="py-3 px-4">Title Tag (Max 60)</th>
                <th className="py-3 px-4">Meta Description (Max 155)</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 rounded-r-xl text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {pages.map((p) => {
                const publicRoute = p.slug === "home" ? "/" : `/${p.slug}`;
                return (
                  <tr key={p.slug} className="hover:bg-bg/30">
                    <td className="py-4 px-4 font-semibold text-text">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-indigo-400">{publicRoute}</span>
                      </div>
                      <span className="text-[11px] text-muted block mt-0.5">{p.h1}</span>
                    </td>

                    <td className="py-4 px-4 max-w-xs">
                      <div className="truncate text-text">{p.title}</div>
                      <div className="flex items-center gap-1.5 mt-1">
                        <span
                          className={`text-[10px] font-mono px-1.5 py-0.2 rounded ${
                            p.title_warning
                              ? "bg-amber-950/80 text-amber-400 border border-amber-800"
                              : "bg-bg text-muted"
                          }`}
                        >
                          {p.title_length} chars
                        </span>
                        {p.title_warning && (
                          <span className="text-[10px] text-amber-400 flex items-center gap-0.5">
                            <AlertTriangle className="w-3 h-3" /> Exceeds 60
                          </span>
                        )}
                      </div>
                    </td>

                    <td className="py-4 px-4 max-w-sm">
                      <div className="truncate text-muted">{p.meta_description}</div>
                      <div className="flex items-center gap-1.5 mt-1">
                        <span
                          className={`text-[10px] font-mono px-1.5 py-0.2 rounded ${
                            p.meta_description_warning
                              ? "bg-amber-950/80 text-amber-400 border border-amber-800"
                              : "bg-bg text-muted"
                          }`}
                        >
                          {p.meta_description_length} chars
                        </span>
                        {p.meta_description_warning && (
                          <span className="text-[10px] text-amber-400 flex items-center gap-0.5">
                            <AlertTriangle className="w-3 h-3" /> Exceeds 155
                          </span>
                        )}
                      </div>
                    </td>

                    <td className="py-4 px-4">
                      {p.is_enabled ? (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-950/60 text-emerald-400 border border-emerald-800/50">
                          Active
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-bg text-muted border border-border">
                          Disabled
                        </span>
                      )}
                    </td>

                    <td className="py-4 px-4 text-right space-x-2">
                      <button
                        onClick={() => setEditingPage({ ...p })}
                        className="px-3 py-1.5 rounded-lg bg-bg hover:bg-border/40 text-xs font-semibold text-text transition-colors inline-flex items-center gap-1"
                      >
                        <Edit className="w-3.5 h-3.5" />
                        <span>Edit</span>
                      </button>
                      <Link
                        href={publicRoute}
                        target="_blank"
                        className="px-2.5 py-1.5 rounded-lg bg-bg hover:bg-border/40 text-muted hover:text-text transition-colors inline-flex items-center"
                        title="View Live Page"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Edit Page Modal */}
      {editingPage && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-3xl bg-surface border border-border p-6 space-y-6 shadow-2xl animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between pb-4 border-b border-border">
              <div>
                <h2 className="text-lg font-bold text-text">Edit Page: /{editingPage.slug}</h2>
                <p className="text-xs text-muted">Update metadata, headings, and toggles.</p>
              </div>
              <button
                onClick={() => setEditingPage(null)}
                className="p-1.5 rounded-xl bg-bg text-muted hover:text-text"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4">
              {/* Title Tag */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-text">Title Tag (Max 60 Recommended)</label>
                  <span
                    className={`text-[11px] font-mono ${
                      editingPage.title.length > 60 ? "text-amber-400 font-bold" : "text-muted"
                    }`}
                  >
                    {editingPage.title.length} / 60
                  </span>
                </div>
                <input
                  type="text"
                  value={editingPage.title}
                  onChange={(e) => setEditingPage({ ...editingPage, title: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-bg border border-border text-sm text-text focus:outline-none focus:border-indigo-500"
                  required
                />
              </div>

              {/* Meta Description */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-text">Meta Description (Max 155 Recommended)</label>
                  <span
                    className={`text-[11px] font-mono ${
                      editingPage.meta_description.length > 155 ? "text-amber-400 font-bold" : "text-muted"
                    }`}
                  >
                    {editingPage.meta_description.length} / 155
                  </span>
                </div>
                <textarea
                  rows={3}
                  value={editingPage.meta_description}
                  onChange={(e) => setEditingPage({ ...editingPage, meta_description: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-bg border border-border text-sm text-text focus:outline-none focus:border-indigo-500"
                  required
                />
              </div>

              {/* H1 Heading */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-text">H1 Heading</label>
                <input
                  type="text"
                  value={editingPage.h1}
                  onChange={(e) => setEditingPage({ ...editingPage, h1: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-bg border border-border text-sm text-text focus:outline-none focus:border-indigo-500"
                  required
                />
              </div>

              {/* Intro Paragraph */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-text">Introductory Paragraph</label>
                <textarea
                  rows={3}
                  value={editingPage.intro}
                  onChange={(e) => setEditingPage({ ...editingPage, intro: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-bg border border-border text-sm text-text focus:outline-none focus:border-indigo-500"
                  required
                />
              </div>

              {/* Toggles */}
              <div className="grid grid-cols-2 gap-4 p-4 rounded-2xl bg-bg/40 border border-border">
                <label className="flex items-center gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editingPage.is_enabled}
                    onChange={(e) => setEditingPage({ ...editingPage, is_enabled: e.target.checked })}
                    className="w-4 h-4 rounded text-indigo-600 focus:ring-0 bg-bg border-border"
                  />
                  <div>
                    <span className="text-xs font-semibold text-text block">Page Enabled</span>
                    <span className="text-[11px] text-muted block">Render and include in sitemap</span>
                  </div>
                </label>

                <label className="flex items-center gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editingPage.noindex}
                    onChange={(e) => setEditingPage({ ...editingPage, noindex: e.target.checked })}
                    className="w-4 h-4 rounded text-indigo-600 focus:ring-0 bg-bg border-border"
                  />
                  <div>
                    <span className="text-xs font-semibold text-text block">noindex Tag</span>
                    <span className="text-[11px] text-muted block">Block search engine indexing</span>
                  </div>
                </label>
              </div>

              {/* Actions */}
              <div className="flex items-center justify-end gap-3 pt-4 border-t border-border">
                <button
                  type="button"
                  onClick={() => setEditingPage(null)}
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
                  <span>Save Page Settings</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
