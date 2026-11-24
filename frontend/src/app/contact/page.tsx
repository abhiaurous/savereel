import type { Metadata } from "next";
import { Mail, MessageSquare } from "lucide-react";
import { siteConfig } from "@/config/site";

export const metadata: Metadata = {
  title: `Contact Us | ${siteConfig.name}`,
};

export default function ContactPage() {
  return (
    <div className="max-w-3xl mx-auto px-4 py-16">
      <div className="text-center space-y-3 mb-10">
        <h1 className="text-3xl font-extrabold text-zinc-900 dark:text-white">
          Contact Us
        </h1>
        <p className="text-zinc-600 dark:text-zinc-400 text-sm sm:text-base">
          Have questions, suggestions, or bug reports? Reach out to the {siteConfig.shortName} team.
        </p>
      </div>

      <div className="p-8 rounded-3xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-xl shadow-indigo-500/5 space-y-6">
        <div className="flex items-start gap-4">
          <div className="p-3 rounded-2xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400">
            <Mail className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-zinc-900 dark:text-zinc-100">
              General Inquiries & Support
            </h2>
            <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">
              For general questions or feature suggestions:
            </p>
            <p className="text-sm font-semibold text-indigo-600 dark:text-indigo-400 mt-1">
              {siteConfig.contactEmail}
            </p>
          </div>
        </div>

        <div className="pt-6 border-t border-zinc-100 dark:border-zinc-800 flex items-start gap-4">
          <div className="p-3 rounded-2xl bg-violet-50 dark:bg-violet-950/60 text-violet-600 dark:text-violet-400">
            <MessageSquare className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-zinc-900 dark:text-zinc-100">
              Technical Feedback & Support
            </h2>
            <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">
              Report extraction issues with specific platforms or submit contributions to our development team.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
