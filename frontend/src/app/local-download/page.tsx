"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Terminal,
  Download,
  Copy,
  Check,
  Laptop,
  Apple,
  Cpu,
  ShieldCheck,
  ExternalLink,
} from "lucide-react";

const DOWNLOAD_BAT_CONTENT = `@echo off
chcp 65001 >nul
title SaveReel - Local CLI Downloader
echo ======================================================
echo           SaveReel Local Download Tool
echo ======================================================
echo.

where yt-dlp >nul 2>nul
if %errorlevel% neq 0 (
    echo [ERROR] yt-dlp was not found in your system PATH.
    echo Please install yt-dlp: https://github.com/yt-dlp/yt-dlp/releases
    echo Or install via: winget install yt-dlp
    pause
    exit /b 1
)

where ffmpeg >nul 2>nul
if %errorlevel% neq 0 (
    echo [WARNING] ffmpeg was not found. High-resolution video and audio merging may fail.
    echo To install ffmpeg: winget install Gyan.FFmpeg
    echo.
)

set /p VIDEO_URL="Enter the video URL: "
if "%VIDEO_URL%"=="" (
    echo No URL provided. Exiting.
    pause
    exit /b 1
)

echo.
echo Choose your active browser to load session cookies:
echo [1] Google Chrome
echo [2] Microsoft Edge
echo [3] Mozilla Firefox
echo [4] Brave
echo [5] None (Anonymous download)
set /p BROWSER_CHOICE="Select option (1-5, default 1): "

set COOKIE_ARG=--cookies-from-browser chrome
if "%BROWSER_CHOICE%"=="2" set COOKIE_ARG=--cookies-from-browser edge
if "%BROWSER_CHOICE%"=="3" set COOKIE_ARG=--cookies-from-browser firefox
if "%BROWSER_CHOICE%"=="4" set COOKIE_ARG=--cookies-from-browser brave
if "%BROWSER_CHOICE%"=="5" set COOKIE_ARG=

echo.
echo Starting download with audio merge...
yt-dlp %COOKIE_ARG% -f "bestvideo+bestaudio/best" --merge-output-format mp4 --no-playlist -P "%USERPROFILE%\\Downloads" "%VIDEO_URL%"

if %errorlevel% equ 0 (
    echo.
    echo [SUCCESS] Video saved to your Downloads folder!
) else (
    echo.
    echo [ERROR] Download encountered an issue. Check the logs above.
)

pause
`;

export default function LocalDownloadPage() {
  const [copiedScript, setCopiedScript] = useState(false);
  const [copiedCommand, setCopiedCommand] = useState<string | null>(null);

  const handleCopyScript = () => {
    navigator.clipboard.writeText(DOWNLOAD_BAT_CONTENT);
    setCopiedScript(true);
    setTimeout(() => setCopiedScript(false), 2500);
  };

  const handleCopyCommand = (cmd: string, key: string) => {
    navigator.clipboard.writeText(cmd);
    setCopiedCommand(key);
    setTimeout(() => setCopiedCommand(null), 2500);
  };

  const handleDownloadBat = () => {
    const blob = new Blob([DOWNLOAD_BAT_CONTENT], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "download.bat";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const commands = {
    windows: 'yt-dlp --cookies-from-browser chrome -f "bestvideo+bestaudio/best" --merge-output-format mp4 "VIDEO_URL"',
    macos: 'yt-dlp --cookies-from-browser safari -f "bestvideo+bestaudio/best" --merge-output-format mp4 "VIDEO_URL"',
    linux: 'yt-dlp --cookies-from-browser firefox -f "bestvideo+bestaudio/best" --merge-output-format mp4 "VIDEO_URL"',
  };

  return (
    <main className="max-w-4xl mx-auto px-4 py-12 sm:py-16">
      <Link
        href="/"
        className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 dark:hover:text-indigo-300 mb-8 group transition-colors"
      >
        <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
        <span>Back to Downloader</span>
      </Link>

      <div className="space-y-6">
        <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full text-xs font-semibold bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 border border-indigo-200/50 dark:border-indigo-800/50">
          <Terminal className="w-3.5 h-3.5" />
          <span>Local CLI Downloader</span>
        </div>

        <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-zinc-900 dark:text-white">
          Simple Local Download via <span className="font-mono text-indigo-600 dark:text-indigo-400">yt-dlp</span>
        </h1>

        <p className="text-base sm:text-lg text-zinc-600 dark:text-zinc-400 leading-relaxed">
          The easiest and most reliable way to download videos that require login or age verification is running <code className="font-mono text-sm px-1.5 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800">yt-dlp --cookies-from-browser</code> directly on your own computer.
        </p>

        {/* Why this is best */}
        <div className="p-5 rounded-2xl bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-800 flex items-start gap-4">
          <ShieldCheck className="w-6 h-6 text-indigo-600 dark:text-indigo-400 shrink-0 mt-0.5" />
          <div className="space-y-1 text-xs sm:text-sm text-indigo-950 dark:text-indigo-200">
            <h3 className="font-bold">Why use --cookies-from-browser?</h3>
            <p className="text-indigo-800 dark:text-indigo-300">
              You do <strong>not</strong> need to manually export or upload any cookie files. <code className="font-mono">yt-dlp</code> safely reads your active logged-in browser session directly from your local profile with zero credentials leaving your machine.
            </p>
          </div>
        </div>

        {/* Windows One-Click Batch Script */}
        <div className="mt-8 p-6 rounded-3xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-lg sm:text-xl font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
                <Laptop className="w-5 h-5 text-indigo-500" />
                <span>Windows Helper: download.bat</span>
              </h2>
              <p className="text-xs sm:text-sm text-zinc-500 dark:text-zinc-400 mt-1">
                Automated script that prompts for your URL and browser, checks ffmpeg, and saves MP4s to your Downloads folder.
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={handleCopyScript}
                type="button"
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-800 dark:text-zinc-200 transition-colors"
              >
                {copiedScript ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-500" />
                    <span>Copied!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy Script</span>
                  </>
                )}
              </button>

              <button
                onClick={handleDownloadBat}
                type="button"
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download download.bat</span>
              </button>
            </div>
          </div>

          {/* Script Preview Box */}
          <div className="relative rounded-2xl bg-zinc-950 p-4 border border-zinc-800 text-xs font-mono text-zinc-300 max-h-64 overflow-y-auto">
            <pre className="whitespace-pre-wrap">{DOWNLOAD_BAT_CONTENT}</pre>
          </div>
        </div>

        {/* Operating System CLI Commands */}
        <div className="mt-10 space-y-5">
          <h2 className="text-xl sm:text-2xl font-bold text-zinc-900 dark:text-white">
            One-Line Commands by Operating System
          </h2>

          {/* Windows */}
          <div className="p-5 rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="font-bold text-sm text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
                <Laptop className="w-4 h-4 text-blue-500" />
                <span>Windows (Command Prompt / PowerShell)</span>
              </span>
              <button
                onClick={() => handleCopyCommand(commands.windows, "win")}
                className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1"
              >
                {copiedCommand === "win" ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedCommand === "win" ? "Copied" : "Copy"}</span>
              </button>
            </div>
            <div className="p-3 rounded-xl bg-zinc-950 text-xs font-mono text-zinc-200 overflow-x-auto border border-zinc-800">
              <code>{commands.windows}</code>
            </div>
            <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
              Install via: <code className="font-mono">winget install yt-dlp Gyan.FFmpeg</code>
            </p>
          </div>

          {/* macOS */}
          <div className="p-5 rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="font-bold text-sm text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
                <Apple className="w-4 h-4 text-zinc-400" />
                <span>macOS (Terminal)</span>
              </span>
              <button
                onClick={() => handleCopyCommand(commands.macos, "mac")}
                className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1"
              >
                {copiedCommand === "mac" ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedCommand === "mac" ? "Copied" : "Copy"}</span>
              </button>
            </div>
            <div className="p-3 rounded-xl bg-zinc-950 text-xs font-mono text-zinc-200 overflow-x-auto border border-zinc-800">
              <code>{commands.macos}</code>
            </div>
            <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
              Install via Homebrew: <code className="font-mono">brew install yt-dlp ffmpeg</code>
            </p>
          </div>

          {/* Linux */}
          <div className="p-5 rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="font-bold text-sm text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
                <Cpu className="w-4 h-4 text-orange-500" />
                <span>Linux (Bash / Zsh)</span>
              </span>
              <button
                onClick={() => handleCopyCommand(commands.linux, "linux")}
                className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1"
              >
                {copiedCommand === "linux" ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedCommand === "linux" ? "Copied" : "Copy"}</span>
              </button>
            </div>
            <div className="p-3 rounded-xl bg-zinc-950 text-xs font-mono text-zinc-200 overflow-x-auto border border-zinc-800">
              <code>{commands.linux}</code>
            </div>
            <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
              Install via package manager: <code className="font-mono">sudo apt install ffmpeg && pip install yt-dlp</code>
            </p>
          </div>
        </div>
      </div>
    </main>
  );
}
