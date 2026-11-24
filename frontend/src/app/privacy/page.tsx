import type { Metadata } from "next";
import { siteConfig } from "@/config/site";

export const metadata: Metadata = {
  title: `Privacy Policy | ${siteConfig.name}`,
};

export default function PrivacyPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 py-16">
      <h1 className="text-3xl font-extrabold text-zinc-900 dark:text-white mb-6">
        Privacy Policy
      </h1>
      <div className="prose dark:prose-invert max-w-none text-sm sm:text-base leading-relaxed text-zinc-600 dark:text-zinc-300 space-y-6">
        <p>
          At {siteConfig.name}, your privacy is paramount. This Privacy Policy outlines our commitment to transparency regarding user data.
        </p>

        <h2 className="text-xl font-bold text-zinc-900 dark:text-white">1. No User Data Collection</h2>
        <p>
          We do not require accounts, logins, email addresses, or personal information to use {siteConfig.shortName}. We do not maintain user profiles or track browsing activity across sessions.
        </p>

        <h2 className="text-xl font-bold text-zinc-900 dark:text-white">2. Temporary Media Processing</h2>
        <p>
          When you request a download, media streams are briefly processed in isolated temporary directories solely to transcode or merge the requested format. Once the streamed response is delivered to your client, temporary files are immediately removed.
        </p>

        <h2 className="text-xl font-bold text-zinc-900 dark:text-white">3. Network Safety & Logs</h2>
        <p>
          Ephemeral server logs may capture standard HTTP headers (such as IP address and user-agent) strictly for anti-abuse rate limiting and server operational stability.
        </p>
      </div>
    </div>
  );
}
