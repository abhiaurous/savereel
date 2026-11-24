import type { Metadata } from "next";
import { siteConfig } from "@/config/site";

export const metadata: Metadata = {
  title: `DMCA & Copyright Compliance | ${siteConfig.name}`,
};

export default function DmcaPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 py-16">
      <h1 className="text-3xl font-extrabold text-zinc-900 dark:text-white mb-6">
        DMCA & Copyright Policy
      </h1>
      <div className="prose dark:prose-invert max-w-none text-sm sm:text-base leading-relaxed text-zinc-600 dark:text-zinc-300 space-y-6">
        <p>
          {siteConfig.name} respects the intellectual property rights of creators and content owners. We comply with the provisions of the Digital Millennium Copyright Act (DMCA).
        </p>

        <h2 className="text-xl font-bold text-zinc-900 dark:text-white">1. Service Nature</h2>
        <p>
          {siteConfig.shortName} operates strictly as a client-driven technical tool. {siteConfig.shortName} does not host, index, or distribute any media files on its servers. All media is retrieved directly from publicly accessible URLs provided by the user.
        </p>

        <h2 className="text-xl font-bold text-zinc-900 dark:text-white">2. Notice and Takedown Procedure</h2>
        <p>
          If you believe that your copyrighted content is being accessed or downloaded in a manner that constitutes infringement, copyright holders may request domain-level or URL pattern exclusions by contacting our designated agent with:
        </p>
        <ul className="list-disc pl-6 space-y-2">
          <li>Identification of the copyrighted work claimed to have been infringed.</li>
          <li>Identification of the specific material or URL pattern to be blocked.</li>
          <li>Your contact information (name, address, email, telephone number).</li>
          <li>A statement made under penalty of perjury that you are authorized to act on behalf of the owner.</li>
        </ul>

        <h2 className="text-xl font-bold text-zinc-900 dark:text-white">3. Contact Agent</h2>
        <p>
          Notices may be submitted to: <span className="font-mono text-indigo-600 dark:text-indigo-400">{siteConfig.dmcaEmail}</span>
        </p>
      </div>
    </div>
  );
}
