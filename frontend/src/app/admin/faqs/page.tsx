"use client";

import { useState, useEffect } from "react";
import {
  HelpCircle,
  Plus,
  Edit,
  Trash2,
  ArrowUp,
  ArrowDown,
  Globe,
  Loader2,
  X,
  Save,
  CheckCircle,
} from "lucide-react";
import { adminFetch } from "@/lib/adminApi";

interface FAQItem {
  id: number;
  page_slug: string | null;
  question: string;
  answer: string;
  sort_order: number;
  is_global: boolean;
  is_enabled: boolean;
  updated_at: string;
}

export default function AdminFAQManager() {
  const [faqs, setFaqs] = useState<FAQItem[]>([]);
  const [selectedFilter, setSelectedFilter] = useState<string>("all");
  const [isLoading, setIsLoading] = useState(true);
  const [editingFaq, setEditingFaq] = useState<FAQItem | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [notification, setNotification] = useState<{ type: "success" | "error"; message: string } | null>(null);

  const loadFaqs = async () => {
    setIsLoading(true);
    try {
      const res = await adminFetch("/api/admin/faqs");
      if (!res.ok) throw new Error("Failed to load FAQs");
      const data = await res.json();
      setFaqs(data);
    } catch (err: any) {
      setNotification({ type: "error", message: err.message || "Failed to load FAQs" });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadFaqs();
  }, []);

  const filteredFaqs = faqs.filter((f) => {
    if (selectedFilter === "all") return true;
    if (selectedFilter === "global") return f.is_global;
    return f.page_slug === selectedFilter;
  });

  const handleSaveFaq = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingFaq) return;

    setIsSaving(true);
    setNotification(null);
    try {
      const isNew = editingFaq.id === 0;
      const endpoint = isNew ? "/api/admin/faqs" : `/api/admin/faqs/${editingFaq.id}`;
      const method = isNew ? "POST" : "PUT";

      const res = await adminFetch(endpoint, {
        method,
        body: JSON.stringify(editingFaq),
      });

      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.detail || "Failed to save FAQ");
      }

      setNotification({ type: "success", message: "FAQ saved successfully!" });
      setEditingFaq(null);
      setIsCreating(false);
      await loadFaqs();
    } catch (err: any) {
      setNotification({ type: "error", message: err.message });
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Are you sure you want to delete this FAQ?")) return;
    try {
      const res = await adminFetch(`/api/admin/faqs/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Failed to delete FAQ");
      setNotification({ type: "success", message: "FAQ deleted." });
      await loadFaqs();
    } catch (err: any) {
      setNotification({ type: "error", message: err.message });
    }
  };

  const handleMove = async (index: number, direction: "up" | "down") => {
    const targetIndex = direction === "up" ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= filteredFaqs.length) return;

    const currentFaq = filteredFaqs[index];
    const targetFaq = filteredFaqs[targetIndex];

    const updated = [
      { id: currentFaq.id, sort_order: targetFaq.sort_order },
      { id: targetFaq.id, sort_order: currentFaq.sort_order },
    ];

    try {
      await adminFetch("/api/admin/faqs/reorder", {
        method: "POST",
        body: JSON.stringify(updated),
      });
      await loadFaqs();
    } catch (err) {
      // ignore
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black tracking-tight text-white">FAQ Manager</h1>
          <p className="text-xs sm:text-sm text-zinc-400 mt-1">
            Create, edit, and reorder accordion FAQs for rich snippets and schema markup.
          </p>
        </div>

        <button
          onClick={() => {
            setEditingFaq({
              id: 0,
              page_slug: selectedFilter === "all" || selectedFilter === "global" ? null : selectedFilter,
              question: "",
              answer: "",
              sort_order: faqs.length,
              is_global: selectedFilter === "global",
              is_enabled: true,
              updated_at: new Date().toISOString(),
            });
            setIsCreating(true);
          }}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-600/30 transition-all w-fit"
        >
          <Plus className="w-4 h-4" />
          <span>Add New FAQ</span>
        </button>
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

      {/* Filter Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 text-xs">
        {[
          { label: "All FAQs", value: "all" },
          { label: "Global FAQs", value: "global" },
          { label: "YouTube Video", value: "youtube-video-downloader" },
          { label: "YouTube Shorts", value: "youtube-shorts-downloader" },
          { label: "YouTube MP3", value: "youtube-to-mp3" },
          { label: "TikTok", value: "tiktok-video-downloader" },
          { label: "Instagram", value: "instagram-reels-downloader" },
          { label: "Pinterest", value: "pinterest-video-downloader" },
          { label: "Facebook", value: "facebook-video-downloader" },
          { label: "Twitter (X)", value: "twitter-video-downloader" },
        ].map((tab) => (
          <button
            key={tab.value}
            onClick={() => setSelectedFilter(tab.value)}
            className={`px-3 py-1.5 rounded-xl font-semibold whitespace-nowrap transition-colors ${
              selectedFilter === tab.value
                ? "bg-indigo-600 text-white shadow-sm"
                : "bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-zinc-200"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* FAQs List */}
      {isLoading ? (
        <div className="flex items-center justify-center py-20 text-zinc-400 gap-3">
          <Loader2 className="w-5 h-5 animate-spin text-indigo-500" />
          <span className="text-sm">Loading FAQs...</span>
        </div>
      ) : filteredFaqs.length === 0 ? (
        <div className="p-12 text-center rounded-3xl bg-zinc-900 border border-zinc-800 text-zinc-500 text-sm">
          No FAQs found for this filter.
        </div>
      ) : (
        <div className="space-y-3">
          {filteredFaqs.map((faq, index) => (
            <div
              key={faq.id}
              className="p-5 rounded-2xl bg-zinc-900 border border-zinc-800 hover:border-zinc-700 transition-all flex flex-col sm:flex-row sm:items-start justify-between gap-4"
            >
              <div className="space-y-2 flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-bold text-white block">{faq.question}</span>
                  {faq.is_global && (
                    <span className="px-2 py-0.2 rounded-full text-[10px] font-semibold bg-violet-950/60 text-violet-400 border border-violet-800/50 flex items-center gap-1">
                      <Globe className="w-2.5 h-2.5" /> Global
                    </span>
                  )}
                  {faq.page_slug && (
                    <span className="px-2 py-0.2 rounded-full text-[10px] font-mono bg-zinc-800 text-zinc-400">
                      /{faq.page_slug}
                    </span>
                  )}
                </div>
                <p className="text-xs text-zinc-400 leading-relaxed">{faq.answer}</p>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-1 shrink-0 self-end sm:self-center">
                <button
                  onClick={() => handleMove(index, "up")}
                  disabled={index === 0}
                  className="p-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-400 hover:text-white disabled:opacity-30"
                  title="Move Up"
                >
                  <ArrowUp className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => handleMove(index, "down")}
                  disabled={index === filteredFaqs.length - 1}
                  className="p-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-400 hover:text-white disabled:opacity-30"
                  title="Move Down"
                >
                  <ArrowDown className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => {
                    setEditingFaq({ ...faq });
                    setIsCreating(false);
                  }}
                  className="p-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-400 hover:text-white ml-2"
                  title="Edit FAQ"
                >
                  <Edit className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => handleDelete(faq.id)}
                  className="p-1.5 rounded-lg bg-zinc-800 hover:bg-red-950/80 text-zinc-400 hover:text-red-400"
                  title="Delete FAQ"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Edit/Create Modal */}
      {editingFaq && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-2xl rounded-3xl bg-zinc-900 border border-zinc-800 p-6 space-y-6 shadow-2xl animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between pb-4 border-b border-zinc-800">
              <h2 className="text-lg font-bold text-white">
                {isCreating ? "Add New FAQ" : `Edit FAQ #${editingFaq.id}`}
              </h2>
              <button
                onClick={() => setEditingFaq(null)}
                className="p-1.5 rounded-xl bg-zinc-800 text-zinc-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveFaq} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-zinc-300">Question</label>
                <input
                  type="text"
                  value={editingFaq.question}
                  onChange={(e) => setEditingFaq({ ...editingFaq, question: e.target.value })}
                  placeholder="e.g., How do I download 1080p videos with audio?"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-800 border border-zinc-700 text-sm text-white focus:outline-none focus:border-indigo-500"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-zinc-300">Answer</label>
                <textarea
                  rows={4}
                  value={editingFaq.answer}
                  onChange={(e) => setEditingFaq({ ...editingFaq, answer: e.target.value })}
                  placeholder="Provide a comprehensive and clear explanation..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-800 border border-zinc-700 text-sm text-white focus:outline-none focus:border-indigo-500"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-zinc-300">Target Page Slug (Optional)</label>
                <input
                  type="text"
                  value={editingFaq.page_slug || ""}
                  onChange={(e) => setEditingFaq({ ...editingFaq, page_slug: e.target.value.trim() || null })}
                  placeholder="e.g. youtube-video-downloader (or leave empty for global)"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-800 border border-zinc-700 text-sm text-white focus:outline-none focus:border-indigo-500 font-mono text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-4 p-4 rounded-2xl bg-zinc-800/40 border border-zinc-800">
                <label className="flex items-center gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editingFaq.is_global}
                    onChange={(e) => setEditingFaq({ ...editingFaq, is_global: e.target.checked })}
                    className="w-4 h-4 rounded text-indigo-600 focus:ring-0 bg-zinc-800 border-zinc-700"
                  />
                  <div>
                    <span className="text-xs font-semibold text-white block">Global FAQ</span>
                    <span className="text-[11px] text-zinc-500 block">Display across all public pages</span>
                  </div>
                </label>

                <label className="flex items-center gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editingFaq.is_enabled}
                    onChange={(e) => setEditingFaq({ ...editingFaq, is_enabled: e.target.checked })}
                    className="w-4 h-4 rounded text-indigo-600 focus:ring-0 bg-zinc-800 border-zinc-700"
                  />
                  <div>
                    <span className="text-xs font-semibold text-white block">Active</span>
                    <span className="text-[11px] text-zinc-500 block">Render on public site</span>
                  </div>
                </label>
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-zinc-800">
                <button
                  type="button"
                  onClick={() => setEditingFaq(null)}
                  className="px-4 py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-xs font-semibold text-zinc-300 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white shadow-lg shadow-indigo-600/30 transition-all flex items-center gap-2 disabled:opacity-50"
                >
                  {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                  <span>Save FAQ</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
