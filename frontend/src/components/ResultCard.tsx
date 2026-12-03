"use client";

import { useState } from "react";
import {
  Film,
  Music,
  RotateCcw,
  Clock,
  User,
  CheckCircle2,
  Loader2,
  ArrowDown,
  FileArchive,
} from "lucide-react";
import { MediaInfo, FormatOption } from "@/lib/types";
import { formatDuration } from "@/lib/utils";
import { getDownloadUrl, getDownloadZipUrl } from "@/lib/api";

interface ResultCardProps {
  media: MediaInfo;
  onReset: () => void;
  onError?: (msg: string) => void;
}

export function ResultCard({ media, onReset, onError }: ResultCardProps) {
  const [activeTab, setActiveTab] = useState<"video" | "audio">("video");
  const [downloadingKey, setDownloadingKey] = useState<string | null>(null);

  const mediaUrl = media.url || media.original_url || "";

  const isYouTube =
    media.platform.toLowerCase().includes("youtube") ||
    media.platform.toLowerCase().includes("short") ||
    mediaUrl.toLowerCase().includes("youtube.com") ||
    mediaUrl.toLowerCase().includes("youtu.be");

  const videoFormats = media.formats.filter((f) => f.type === "video");
  const audioFormats = media.formats.filter((f) => f.type === "audio");
  const currentFormats = activeTab === "video" ? videoFormats : audioFormats;

  const triggerDownload = (url: string, key: string) => {
    setDownloadingKey(key);
    try {
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", "");
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (err: any) {
      if (onError) onError(err?.message || "Download initiation failed.");
    }

    setTimeout(() => {
      setDownloadingKey(null);
    }, 6000);
  };

  const handleDownloadMp4 = (format: FormatOption) => {
    const key = `mp4-${format.height || format.format_id}`;
    const endpoint = getDownloadUrl(mediaUrl, {
      height: format.height,
      formatId: format.format_id,
      type: "video",
      title: media.title,
      cookiesToken: media.cookies_token,
    });
    triggerDownload(endpoint, key);
  };

  const handleDownloadZip = (format: FormatOption) => {
    const key = `zip-${format.height || format.format_id}`;
    const endpoint = getDownloadZipUrl(mediaUrl, format.height, media.cookies_token);
    triggerDownload(endpoint, key);
  };

  const handleDownloadAudio = (format: FormatOption) => {
    const key = `audio-${format.audio_format || format.ext}`;
    const endpoint = getDownloadUrl(mediaUrl, {
      type: "audio",
      audioFormat: format.audio_format || format.ext,
      formatId: format.format_id,
      title: media.title,
      cookiesToken: media.cookies_token,
    });
    triggerDownload(endpoint, key);
  };

  const isProcessing = downloadingKey !== null;

  return (
    <div className="w-full max-w-hero mx-auto mt-8 p-5 sm:p-6 rounded-card border border-border bg-surface transition-colors duration-150">
      {/* Media Header (Stacked on mobile, 16:9 on left) */}
      <div className="flex flex-col sm:flex-row gap-5 items-start">
        {/* 16:9 Thumbnail */}
        <div className="relative w-full sm:w-60 aspect-video bg-bg rounded-card overflow-hidden shrink-0 border border-border">
          {media.thumbnail ? (
            <img
              src={media.thumbnail}
              alt={media.title}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-muted">
              <Film className="w-10 h-10" strokeWidth={1.5} />
            </div>
          )}

          {media.duration && (
            <div className="absolute bottom-2 right-2 px-2 py-0.5 rounded-card bg-black/80 text-white text-xs font-mono font-medium flex items-center gap-1">
              <Clock className="w-3 h-3" strokeWidth={1.5} />
              <span>{formatDuration(media.duration)}</span>
            </div>
          )}
        </div>

        {/* Video Info on right */}
        <div className="flex-1 flex flex-col justify-between min-w-0 w-full space-y-3">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-2">
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-pill text-xs font-medium bg-accent/10 text-accent border border-accent/20">
                <CheckCircle2 className="w-3 h-3" strokeWidth={1.5} />
                <span>{media.platform}</span>
              </span>

              {media.uploader && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-pill text-xs font-medium bg-bg text-muted border border-border truncate max-w-[200px]">
                  <User className="w-3 h-3 shrink-0" strokeWidth={1.5} />
                  <span className="truncate">{media.uploader}</span>
                </span>
              )}
            </div>

            <h2 className="font-semibold text-base sm:text-lg text-text leading-snug line-clamp-2">
              {media.title}
            </h2>
          </div>

          <div className="pt-2 border-t border-border flex items-center justify-between">
            <button
              onClick={onReset}
              type="button"
              className="flex items-center gap-1.5 text-xs font-medium text-muted hover:text-text transition-colors duration-150"
            >
              <RotateCcw className="w-3.5 h-3.5" strokeWidth={1.5} />
              <span>Download another</span>
            </button>
          </div>
        </div>
      </div>

      {/* Segmented Control Tabs */}
      <div className="mt-6 pt-5 border-t border-border">
        <div className="flex items-center p-1 rounded-card bg-bg border border-border w-fit">
          <button
            onClick={() => setActiveTab("video")}
            type="button"
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-card text-xs sm:text-sm font-medium transition-colors duration-150 ${
              activeTab === "video"
                ? "bg-surface text-accent font-semibold shadow-xs"
                : "text-muted hover:text-text"
            }`}
          >
            <Film className="w-4 h-4" strokeWidth={1.5} />
            <span>Video (MP4)</span>
          </button>

          <button
            onClick={() => setActiveTab("audio")}
            type="button"
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-card text-xs sm:text-sm font-medium transition-colors duration-150 ${
              activeTab === "audio"
                ? "bg-surface text-accent font-semibold shadow-xs"
                : "text-muted hover:text-text"
            }`}
          >
            <Music className="w-4 h-4" strokeWidth={1.5} />
            <span>Audio (MP3 / M4A)</span>
          </button>
        </div>

        {/* Processing State */}
        {isProcessing && (
          <div className="mt-4 p-3 rounded-card bg-accent/5 border border-accent/20 flex items-center gap-3">
            <Loader2 className="w-4 h-4 text-accent animate-spin shrink-0" strokeWidth={1.5} />
            <div className="text-xs sm:text-sm text-text">
              Merging audio and video streams, please wait...
            </div>
          </div>
        )}

        {/* Quality Options Table */}
        <div className="mt-4 divide-y divide-border border border-border rounded-card overflow-hidden bg-bg">
          {currentFormats.length === 0 ? (
            <div className="p-6 text-center text-sm text-muted">
              No options available for this format.
            </div>
          ) : (
            currentFormats.map((fmt) => {
              const mp4Key = `mp4-${fmt.height || fmt.format_id}`;
              const zipKey = `zip-${fmt.height || fmt.format_id}`;
              const audioKey = `audio-${fmt.audio_format || fmt.ext}`;

              const isMp4Downloading = downloadingKey === mp4Key;
              const isZipDownloading = downloadingKey === zipKey;
              const isAudioDownloading = downloadingKey === audioKey;

              return (
                <div
                  key={`${fmt.type}-${fmt.height || fmt.format_id}-${fmt.audio_format || ""}`}
                  className="flex flex-col sm:flex-row sm:items-center justify-between p-3 sm:p-3.5 hover:bg-surface gap-3 transition-colors duration-150"
                >
                  <div className="flex items-center gap-3">
                    <span className="font-semibold text-sm sm:text-base text-text">
                      {fmt.label}
                    </span>
                    <span className="px-2 py-0.5 rounded-card text-xs font-mono font-medium bg-surface border border-border text-muted">
                      {fmt.ext.toUpperCase()}
                    </span>
                    <span className="text-xs text-muted">
                      {fmt.filesize_formatted}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {fmt.type === "video" ? (
                      <>
                        {/* Download MP4 button */}
                        <button
                          onClick={() => handleDownloadMp4(fmt)}
                          disabled={isProcessing}
                          type="button"
                          className="flex items-center gap-1.5 px-4 py-2 rounded-card text-xs sm:text-sm font-semibold bg-accent hover:bg-accent-hover text-white disabled:opacity-50 transition-colors duration-150"
                        >
                          {isMp4Downloading ? (
                            <>
                              <Loader2 className="w-4 h-4 animate-spin" strokeWidth={1.5} />
                              <span>Merging...</span>
                            </>
                          ) : (
                            <>
                              <ArrowDown className="w-4 h-4" strokeWidth={1.5} />
                              <span>Download MP4</span>
                            </>
                          )}
                        </button>

                        {/* Download ZIP button as secondary text link */}
                        {isYouTube && (
                          <button
                            onClick={() => handleDownloadZip(fmt)}
                            disabled={isProcessing}
                            type="button"
                            title="Download separate video and audio streams in a ZIP archive"
                            className="flex items-center gap-1 px-3 py-2 text-xs font-medium text-muted hover:text-text transition-colors duration-150"
                          >
                            {isZipDownloading ? (
                              <>
                                <Loader2 className="w-3.5 h-3.5 animate-spin" strokeWidth={1.5} />
                                <span>Zipping...</span>
                              </>
                            ) : (
                              <>
                                <FileArchive className="w-3.5 h-3.5" strokeWidth={1.5} />
                                <span>ZIP (Separate)</span>
                              </>
                            )}
                          </button>
                        )}
                      </>
                    ) : (
                      /* Audio extraction button */
                      <button
                        onClick={() => handleDownloadAudio(fmt)}
                        disabled={isProcessing}
                        type="button"
                        className="flex items-center gap-1.5 px-4 py-2 rounded-card text-xs sm:text-sm font-semibold bg-accent hover:bg-accent-hover text-white disabled:opacity-50 transition-colors duration-150"
                      >
                        {isAudioDownloading ? (
                          <>
                            <Loader2 className="w-4 h-4 animate-spin" strokeWidth={1.5} />
                            <span>Extracting...</span>
                          </>
                        ) : (
                          <>
                            <ArrowDown className="w-4 h-4" strokeWidth={1.5} />
                            <span>Download {fmt.ext.toUpperCase()}</span>
                          </>
                        )}
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Subtle note for YouTube streams */}
        {activeTab === "video" && isYouTube && (
          <p className="text-xs text-muted mt-3 text-center">
            Need raw original streams? Use the secondary ZIP option above.
          </p>
        )}
      </div>
    </div>
  );
}
