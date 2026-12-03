"use client";

import { useState, useEffect } from "react";
import { Key, Send, RefreshCw, CheckCircle, ExternalLink, Loader2, Copy, Check, ShieldCheck } from "lucide-react";
import { adminFetch } from "@/lib/adminApi";

export default function AdminIndexingPage() {
  const [indexnowKey, setIndexnowKey] = useState("");
  const [keyLocation, setKeyLocation] = useState("");
  const [domain, setDomain] = useState("");
  const [instructions, setInstructions] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isPinging, setIsPinging] = useState(false);
  const [copied, setCopied] = useState(false);
  const [resultMessage, setResultMessage] = useState<{ type: "success" | "warning"; text: string } | null>(null);

  const loadIndexing = async () => {
    setIsLoading(true);
    try {
      const res = await adminFetch("/api/admin/indexing");
      if (!res.ok) throw new Error("Failed to load indexing settings");
      const data = await res.json();
      setIndexnowKey(data.indexnow_key);
      setKeyLocation(data.key_location);
      setDomain(data.canonical_domain);
      setInstructions(data.search_console_instructions || []);
    } catch {
      // ignore
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadIndexing();
  }, []);

  const handleGenerateKey = async () => {
    setIsGenerating(true);
    setResultMessage(null);
    try {
      const res = await adminFetch("/api/admin/indexing/generate-key", { method: "POST" });
      const data = await res.json();
      setIndexnowKey(data.indexnow_key);
      setKeyLocation(`${domain}/${data.indexnow_key}.txt`);
      setResultMessage({ type: "success", text: "Generated fresh IndexNow verification key!" });
    } catch (err: any) {
      setResultMessage({ type: "warning", text: "Failed to generate new key." });
    } finally {
      setIsGenerating(false);
    }
  };

  const handlePing = async () => {
    setIsPinging(true);
    setResultMessage(null);
    try {
      const res = await adminFetch("/api/admin/indexing/ping", { method: "POST" });
      const data = await res.json();
      setResultMessage({
        type: data.status === "ok" ? "success" : "warning",
        text: data.message,
      });
    } catch {
      setResultMessage({ type: "warning", text: "Ping request failed." });
    } finally {
      setIsPinging(false);
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20 text-muted gap-3">
        <Loader2 className="w-5 h-5 animate-spin text-indigo-500" />
        <span className="text-sm">Loading indexing tools...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black tracking-tight text-text">Search Indexing & Protocols</h1>
        <p className="text-xs sm:text-sm text-muted mt-1">
          Accelerate search discovery on Google, Bing, Yandex, and Seznam via Google Search Console and IndexNow.
        </p>
      </div>

      {resultMessage && (
        <div
          className={`p-4 rounded-2xl flex items-center justify-between text-xs font-semibold ${
            resultMessage.type === "success"
              ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20"
              : "bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20"
          }`}
        >
          <span>{resultMessage.text}</span>
          <button onClick={() => setResultMessage(null)} className="text-muted hover:text-text">
            ✕
          </button>
        </div>
      )}

      {/* IndexNow Section */}
      <div className="p-6 rounded-3xl bg-surface border border-border space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <span className="text-xs font-bold uppercase tracking-wider text-indigo-400 block">Instant Crawling</span>
            <h2 className="text-lg font-bold text-text">IndexNow Integration (Bing, Yandex, Seznam)</h2>
            <p className="text-xs text-muted">
              IndexNow instantly notifies search engines whenever URLs or content are updated on your website.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleGenerateKey}
              disabled={isGenerating}
              className="px-3.5 py-2 rounded-xl bg-bg hover:bg-border/40 text-xs font-semibold text-text transition-colors inline-flex items-center gap-1.5 disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isGenerating ? "animate-spin" : ""}`} />
              <span>Generate New Key</span>
            </button>

            <button
              onClick={handlePing}
              disabled={isPinging}
              className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white shadow-lg shadow-indigo-600/30 transition-all inline-flex items-center gap-2 disabled:opacity-50"
            >
              {isPinging ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
              <span>Ping All URLs Now</span>
            </button>
          </div>
        </div>

        {/* Key Display */}
        <div className="p-4 rounded-2xl bg-bg border border-border space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <span className="text-xs font-semibold text-muted">Current IndexNow Key</span>
            <div className="flex items-center gap-2">
              <code className="text-xs font-mono text-indigo-400 bg-surface px-2 py-1 rounded border border-border">
                {indexnowKey}
              </code>
              <button
                onClick={() => copyToClipboard(indexnowKey)}
                className="p-1.5 rounded-lg bg-bg text-muted hover:text-text"
                title="Copy Key"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              </button>
            </div>
          </div>

          <div className="pt-2 border-t border-border/80 flex items-center justify-between text-xs text-muted">
            <span>Hosted Key Verification File:</span>
            <span className="font-mono text-muted">{keyLocation}</span>
          </div>
        </div>
      </div>

      {/* Google Search Console Guide */}
      <div className="p-6 rounded-3xl bg-surface border border-border space-y-4">
        <div className="flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-400 block">Google Search</span>
            <h2 className="text-lg font-bold text-text">Google Search Console Setup Guide</h2>
          </div>
          <a
            href="https://search.google.com/search-console"
            target="_blank"
            rel="noopener noreferrer"
            className="px-3.5 py-2 rounded-xl bg-bg hover:bg-border/40 text-xs font-semibold text-text transition-colors inline-flex items-center gap-1.5"
          >
            <span>Open Search Console</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>

        <div className="p-5 rounded-2xl bg-bg border border-border space-y-3">
          <p className="text-xs text-text leading-relaxed">
            Google Indexing API only accepts JobPosting and BroadcastEvent metadata. For general media downloader
            websites, Google indexes URLs exclusively through <strong>Google Search Console sitemap submission</strong>.
          </p>

          <div className="space-y-2 pt-2">
            {instructions.map((step, idx) => (
              <div key={idx} className="flex items-start gap-2.5 text-xs text-muted">
                <span className="w-5 h-5 rounded-full bg-indigo-600/20 text-indigo-400 flex items-center justify-center shrink-0 font-bold text-[10px]">
                  {idx + 1}
                </span>
                <span className="mt-0.5">{step}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
