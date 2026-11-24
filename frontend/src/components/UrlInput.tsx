"use client";

import { useState } from "react";
import { Clipboard, ArrowDown, Loader2, X, Link2 } from "lucide-react";

interface UrlInputProps {
  url: string;
  setUrl: (url: string) => void;
  onSubmit: (url: string) => void;
  isLoading: boolean;
}

export function UrlInput({ url, setUrl, onSubmit, isLoading }: UrlInputProps) {
  const [pasteError, setPasteError] = useState<string | null>(null);

  const handlePaste = async () => {
    try {
      setPasteError(null);
      const text = await navigator.clipboard.readText();
      if (text) {
        setUrl(text.trim());
        onSubmit(text.trim());
      }
    } catch {
      setPasteError("Clipboard permission denied. Please paste manually.");
      setTimeout(() => setPasteError(null), 3000);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (url.trim()) {
      onSubmit(url.trim());
    }
  };

  return (
    <div className="w-full max-w-hero mx-auto">
      <form onSubmit={handleSubmit} className="relative">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 p-1.5 rounded-input bg-surface border border-border focus-within:border-accent transition-colors duration-150">
          {/* URL Input Row */}
          <div className="flex-1 flex items-center px-3 gap-2.5 min-w-0">
            <Link2 className="w-5 h-5 text-muted shrink-0" strokeWidth={1.5} />
            <input
              type="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="Paste public video URL (YouTube, Shorts, TikTok, Reels, Facebook, X...)"
              className="w-full py-2.5 bg-transparent text-text placeholder:text-muted text-sm sm:text-base outline-none truncate"
              disabled={isLoading}
              required
              aria-label="Video URL input"
            />
            {url && (
              <button
                type="button"
                onClick={() => setUrl("")}
                className="p-1 rounded-full text-muted hover:text-text transition-colors duration-150"
                aria-label="Clear URL"
              >
                <X className="w-4 h-4" strokeWidth={1.5} />
              </button>
            )}
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-2 shrink-0 px-1 sm:px-0 pb-1 sm:pb-0">
            <button
              type="button"
              onClick={handlePaste}
              disabled={isLoading}
              className="flex-1 sm:flex-initial flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-input text-sm font-medium bg-bg hover:bg-border/40 border border-border text-text transition-colors duration-150"
            >
              <Clipboard className="w-4 h-4 text-muted" strokeWidth={1.5} />
              <span>Paste</span>
            </button>

            <button
              type="submit"
              disabled={isLoading || !url.trim()}
              className="flex-1 sm:flex-initial flex items-center justify-center gap-2 px-5 py-2.5 rounded-input text-sm font-semibold bg-accent hover:bg-accent-hover text-white disabled:opacity-50 disabled:pointer-events-none transition-colors duration-150"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" strokeWidth={1.5} />
                  <span>Fetching...</span>
                </>
              ) : (
                <>
                  <ArrowDown className="w-5 h-5" strokeWidth={1.5} />
                  <span>Download</span>
                </>
              )}
            </button>
          </div>
        </div>
      </form>

      {pasteError && (
        <p className="mt-2 text-xs text-center text-amber-500 font-medium">
          {pasteError}
        </p>
      )}
    </div>
  );
}
