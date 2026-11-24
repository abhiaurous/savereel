"use client";

import { useState, useEffect } from "react";
import { Search, Save, RefreshCw, CheckCircle, AlertCircle, Loader2, X, ExternalLink } from "lucide-react";
import { adminFetch } from "@/lib/adminApi";

export default function AdminSEOSettings() {
  const [siteName, setSiteName] = useState("SaveReel.pro");
  const [titleTemplate, setTitleTemplate] = useState("%s | SaveReel.pro");
  const [defaultOgImage, setDefaultOgImage] = useState("/og-image.png");
  const [canonicalDomain, setCanonicalDomain] = useState("http://localhost:3000");
  const [robotsTxt, setRobotsTxt] = useState("");
  const [lastSitemapRun, setLastSitemapRun] = useState<string | null>(null);

  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isRegenerating, setIsRegenerating] = useState(false);
  const [notification, setNotification] = useState<{ type: "success" | "error"; message: string } | null>(null);

  const loadSettings = async () => {
    setIsLoading(true);
    try {
      const res = await adminFetch("/api/admin/seo");
      if (!res.ok) throw new Error("Failed to load SEO settings");
      const data = await res.json();
      setSiteName(data.site_name);
      setTitleTemplate(data.title_template);
      setDefaultOgImage(data.default_og_image);
      setCanonicalDomain(data.canonical_domain);
      setRobotsTxt(data.robots_txt);
      setLastSitemapRun(data.sitemap_last_generated);
    } catch (err: any) {
      setNotification({ type: "error", message: err.message });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadSettings();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setNotification(null);
    try {
      const res = await adminFetch("/api/admin/seo", {
        method: "PUT",
        body: JSON.stringify({
          site_name: siteName,
          title_template: titleTemplate,
          default_og_image: defaultOgImage,
          canonical_domain: canonicalDomain,
          robots_txt: robotsTxt,
        }),
      });

      if (!res.ok) throw new Error("Failed to update SEO settings");
      setNotification({ type: "success", message: "Global SEO settings and robots.txt saved successfully!" });
    } catch (err: any) {
      setNotification({ type: "error", message: err.message });
    } finally {
      setIsSaving(false);
    }
  };

  const handleRegenerateSitemap = async () => {
    setIsRegenerating(true);
    setNotification(null);
    try {
      const res = await adminFetch("/api/admin/seo/regenerate-sitemap", { method: "POST" });
      if (!res.ok) throw new Error("Failed to regenerate sitemap");
      const data = await res.json();
      setLastSitemapRun(data.sitemap_last_generated);
      setNotification({
        type: "success",
        message: `Sitemap refreshed successfully with ${data.urls_included} indexable URLs!`,
      });
    } catch (err: any) {
      setNotification({ type: "error", message: err.message });
    } finally {
      setIsRegenerating(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20 text-zinc-400 gap-3">
        <Loader2 className="w-5 h-5 animate-spin text-indigo-500" />
        <span className="text-sm">Loading SEO configuration...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-black tracking-tight text-white">SEO & Robots Settings</h1>
        <p className="text-xs sm:text-sm text-zinc-400 mt-1">
          Configure canonical domains, global metadata templates, dynamic robots.txt, and sitemaps.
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

      {/* Sitemap Quick Action Card */}
      <div className="p-6 rounded-3xl bg-zinc-900 border border-zinc-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-indigo-400 block">Sitemap Engine</span>
          <h3 className="text-base font-bold text-white mt-1">Dynamic sitemap.xml</h3>
          <p className="text-xs text-zinc-400 mt-0.5">
            Last run:{" "}
            <span className="font-mono text-zinc-200">
              {lastSitemapRun ? new Date(lastSitemapRun).toLocaleString() : "Never"}
            </span>
          </p>
        </div>

        <div className="flex items-center gap-2">
          <a
            href="/sitemap.xml"
            target="_blank"
            className="px-3.5 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-xs font-semibold text-zinc-300 transition-colors inline-flex items-center gap-1.5"
          >
            <span>View XML</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
          <button
            onClick={handleRegenerateSitemap}
            disabled={isRegenerating}
            className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white shadow-lg shadow-indigo-600/30 transition-all flex items-center gap-2 disabled:opacity-50"
          >
            {isRegenerating ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
            <span>Regenerate Sitemap</span>
          </button>
        </div>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        <div className="p-6 rounded-3xl bg-zinc-900 border border-zinc-800 space-y-4">
          <h2 className="text-base font-bold text-white">Global Domain & Meta Defaults</h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-zinc-300">Site Name</label>
              <input
                type="text"
                value={siteName}
                onChange={(e) => setSiteName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-800 border border-zinc-700 text-sm text-white focus:outline-none focus:border-indigo-500"
                required
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-zinc-300">Title Template</label>
              <input
                type="text"
                value={titleTemplate}
                onChange={(e) => setTitleTemplate(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-800 border border-zinc-700 text-sm text-white focus:outline-none focus:border-indigo-500 font-mono text-xs"
                required
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-zinc-300">Canonical Domain (Origin)</label>
              <input
                type="text"
                value={canonicalDomain}
                onChange={(e) => setCanonicalDomain(e.target.value)}
                placeholder="https://yourdomain.com"
                className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-800 border border-zinc-700 text-sm text-white focus:outline-none focus:border-indigo-500 font-mono text-xs"
                required
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-zinc-300">Default OpenGraph Image Path</label>
              <input
                type="text"
                value={defaultOgImage}
                onChange={(e) => setDefaultOgImage(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-800 border border-zinc-700 text-sm text-white focus:outline-none focus:border-indigo-500 font-mono text-xs"
                required
              />
            </div>
          </div>
        </div>

        {/* Robots.txt Editor */}
        <div className="p-6 rounded-3xl bg-zinc-900 border border-zinc-800 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-white">Dynamic robots.txt Content</h2>
              <p className="text-xs text-zinc-400">Controls crawling permissions for search engine bots.</p>
            </div>
            <a
              href="/robots.txt"
              target="_blank"
              className="text-xs font-semibold text-indigo-400 hover:underline flex items-center gap-1"
            >
              <span>View Live /robots.txt</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>

          <textarea
            rows={7}
            value={robotsTxt}
            onChange={(e) => setRobotsTxt(e.target.value)}
            className="w-full p-4 rounded-2xl bg-zinc-950 border border-zinc-800 font-mono text-xs text-zinc-200 focus:outline-none focus:border-indigo-500 leading-relaxed"
            required
          />
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={isSaving}
            className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white shadow-lg shadow-indigo-600/30 transition-all flex items-center gap-2 disabled:opacity-50"
          >
            {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            <span>Save SEO & Robots Configuration</span>
          </button>
        </div>
      </form>
    </div>
  );
}
