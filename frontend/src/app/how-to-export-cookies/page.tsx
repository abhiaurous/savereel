import Link from "next/link";
import { ArrowLeft, Cookie, ShieldCheck, Key, CheckCircle2, AlertTriangle, ExternalLink } from "lucide-react";
import { siteConfig } from "@/config/site";

export const metadata = {
  title: `How to Export Cookies (Netscape Format) - ${siteConfig.name}`,
  description:
    `Learn how to safely export cookies.txt from your browser to download login-required, age-restricted, or member-only videos on ${siteConfig.name}.`,
};

export default function HowToExportCookiesPage() {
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
          <Cookie className="w-3.5 h-3.5" />
          <span>Authentication Guide</span>
        </div>

        <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-zinc-900 dark:text-white">
          How to Export Cookies for Restricted Media
        </h1>

        <p className="text-base sm:text-lg text-zinc-600 dark:text-zinc-400 leading-relaxed">
          Some platforms (such as YouTube age-restricted videos, private Instagram Reels, or member-only posts) require an active account to view. {siteConfig.shortName} allows you to provide an ephemeral Netscape <code className="font-mono text-sm px-1.5 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 text-indigo-600 dark:text-indigo-400">cookies.txt</code> file to download this content.
        </p>

        {/* Security & Privacy Banner */}
        <div className="p-5 rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 flex items-start gap-4">
          <ShieldCheck className="w-6 h-6 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
          <div className="space-y-1 text-xs sm:text-sm text-emerald-900 dark:text-emerald-200">
            <h3 className="font-bold">Our Privacy Guarantee</h3>
            <p className="text-emerald-800 dark:text-emerald-300">
              {siteConfig.shortName} handles your cookies with zero persistence. Your uploaded file is written to an ephemeral, randomly generated temporary file for your single download request only, and is immediately deleted once the stream finishes.
            </p>
          </div>
        </div>

        {/* Step-by-Step Guide */}
        <div className="mt-10 space-y-8">
          <h2 className="text-xl sm:text-2xl font-bold text-zinc-900 dark:text-white flex items-center gap-2">
            <span>Step-by-Step Instructions</span>
          </h2>

          <div className="grid gap-6">
            {/* Step 1 */}
            <div className="p-6 rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 space-y-3">
              <div className="flex items-center gap-3">
                <span className="w-8 h-8 rounded-xl bg-indigo-600 text-white font-bold text-sm flex items-center justify-center shrink-0">
                  1
                </span>
                <h3 className="font-bold text-base sm:text-lg text-zinc-900 dark:text-zinc-100">
                  Install a Trusted Cookie Export Extension
                </h3>
              </div>
              <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed pl-11">
                We strongly recommend open-source, privacy-focused extensions that operate entirely offline on your computer:
              </p>
              <ul className="list-disc list-inside text-xs sm:text-sm text-zinc-700 dark:text-zinc-300 pl-11 space-y-1.5 font-medium">
                <li>
                  <strong>Chrome / Brave / Edge:</strong>{" "}
                  <a
                    href="https://chromewebstore.google.com/detail/get-cookiestxt-locally/cclelndahbckbenkjhflpdbgdldlbecc"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-indigo-600 dark:text-indigo-400 underline inline-flex items-center gap-1"
                  >
                    Get cookies.txt LOCALLY (Open Source) <ExternalLink className="w-3 h-3" />
                  </a>
                </li>
                <li>
                  <strong>Mozilla Firefox:</strong>{" "}
                  <a
                    href="https://addons.mozilla.org/en-US/firefox/addon/cookies-txt/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-indigo-600 dark:text-indigo-400 underline inline-flex items-center gap-1"
                  >
                    cookies.txt Extension <ExternalLink className="w-3 h-3" />
                  </a>
                </li>
              </ul>
            </div>

            {/* Step 2 */}
            <div className="p-6 rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 space-y-3">
              <div className="flex items-center gap-3">
                <span className="w-8 h-8 rounded-xl bg-indigo-600 text-white font-bold text-sm flex items-center justify-center shrink-0">
                  2
                </span>
                <h3 className="font-bold text-base sm:text-lg text-zinc-900 dark:text-zinc-100">
                  Log into the Video Platform
                </h3>
              </div>
              <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed pl-11">
                Open a new browser tab and log into the platform hosting the video (e.g. YouTube, Instagram, Facebook, TikTok, or X). Make sure you can view the video in your browser without any restriction prompts.
              </p>
            </div>

            {/* Step 3 */}
            <div className="p-6 rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 space-y-3">
              <div className="flex items-center gap-3">
                <span className="w-8 h-8 rounded-xl bg-indigo-600 text-white font-bold text-sm flex items-center justify-center shrink-0">
                  3
                </span>
                <h3 className="font-bold text-base sm:text-lg text-zinc-900 dark:text-zinc-100">
                  Export as Netscape Format
                </h3>
              </div>
              <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed pl-11">
                Click the extension icon in your browser toolbar while on the video page. Click <strong>Export</strong> or <strong>Download</strong> to save the <code className="font-mono text-xs px-1.5 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800">cookies.txt</code> file to your computer.
              </p>
            </div>

            {/* Step 4 */}
            <div className="p-6 rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 space-y-3">
              <div className="flex items-center gap-3">
                <span className="w-8 h-8 rounded-xl bg-indigo-600 text-white font-bold text-sm flex items-center justify-center shrink-0">
                  4
                </span>
                <h3 className="font-bold text-base sm:text-lg text-zinc-900 dark:text-zinc-100">
                  Upload & Download in {siteConfig.shortName}
                </h3>
              </div>
              <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed pl-11">
                Return to the {siteConfig.shortName} home page, click <strong>Upload Netscape cookies.txt</strong>, choose the file you just exported, and click <strong>Retry with Cookies</strong>. Your video will be extracted with full quality options.
              </p>
            </div>
          </div>
        </div>

        {/* Security Best Practices */}
        <div className="mt-8 p-6 rounded-2xl bg-zinc-50 dark:bg-zinc-900/40 border border-zinc-200 dark:border-zinc-800 space-y-3">
          <div className="flex items-center gap-2 text-zinc-900 dark:text-zinc-100 font-bold text-sm sm:text-base">
            <AlertTriangle className="w-4 h-4 text-amber-500" />
            <span>Important Security Best Practices</span>
          </div>
          <ul className="list-disc list-inside text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 space-y-2">
            <li>Never send your exported cookies file to other people or public forums.</li>
            <li>For maximum security, you can use a secondary or burner account on the target platform.</li>
            <li>If you self-host {siteConfig.shortName}, you can also permanently place a <code className="font-mono">cookies.txt</code> file on the server and point <code className="font-mono">COOKIES_FILE=</code> to it in your <code className="font-mono">.env</code>.</li>
          </ul>
        </div>

        {/* Alternative link */}
        <div className="mt-8 text-center pt-6 border-t border-zinc-200 dark:border-zinc-800">
          <p className="text-xs sm:text-sm text-zinc-500 dark:text-zinc-400 mb-3">
            Prefer downloading directly on your own machine without exporting files?
          </p>
          <Link
            href="/local-download"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs sm:text-sm shadow-md transition-all"
          >
            <span>See Simple Local Download Guide</span>
          </Link>
        </div>
      </div>
    </main>
  );
}
