import type { Metadata } from "next";
import { siteConfig } from "@/config/site";

export const metadata: Metadata = {
  title: `Terms of Service | ${siteConfig.name}`,
};

export default function TermsPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 py-16">
      <h1 className="text-3xl font-extrabold text-zinc-900 dark:text-white mb-6">
        Terms of Service
      </h1>
      <div className="prose dark:prose-invert max-w-none text-sm sm:text-base leading-relaxed text-zinc-600 dark:text-zinc-300 space-y-6">
        <p>
          Welcome to {siteConfig.name}. By using this service, you agree to comply with and be bound by the following terms and conditions.
        </p>

        <h2 className="text-xl font-bold text-zinc-900 dark:text-white">1. Permitted Use</h2>
        <p>
          {siteConfig.shortName} is designed exclusively for personal, non-commercial use, educational research, personal media backup, and archiving public content for which you possess the intellectual property rights or explicit permission from the original copyright holder.
        </p>

        <h2 className="text-xl font-bold text-zinc-900 dark:text-white">2. Intellectual Property</h2>
        <p>
          You acknowledge that you must not use this tool to infringe upon any copyrights, trademarks, or proprietary rights. You are solely responsible for ensuring that your downloading and use of any third-party media adheres to all applicable regional and international copyright laws.
        </p>

        <h2 className="text-xl font-bold text-zinc-900 dark:text-white">3. Disclaimer of Warranties</h2>
        <p>
          {siteConfig.shortName} is provided &ldquo;as is&rdquo; without warranties of any kind, whether express or implied. We do not host, store, or manage any videos on our servers; media streams are processed temporarily on demand and immediately purged.
        </p>
      </div>
    </div>
  );
}
