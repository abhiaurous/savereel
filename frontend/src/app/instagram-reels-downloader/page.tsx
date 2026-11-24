import type { Metadata } from "next";
import { SeoPageTemplate } from "@/components/SeoPageTemplate";

export const metadata: Metadata = {
  title: "Instagram Reels Downloader - Free HD MP4 | SaveReel.pro",
  description:
    "Free Instagram Reels Downloader. Save Reels, clips, and videos in 1080p Full HD MP4 with original audio. No login or app installation required.",
  alternates: {
    canonical: "https://savereel.pro/instagram-reels-downloader",
  },
};

export default function InstagramReelsDownloaderPage() {
  return (
    <SeoPageTemplate
      slug="instagram-reels-downloader"
      badge="Instagram Reels"
      title="Instagram Reels Downloader - Save 1080p HD Reels"
      subtitle="Save Instagram Reels, clips, and videos in Full HD 1080p MP4 with clear original audio. Completely free and runs in your browser."
      steps={[
        {
          title: "Copy Reel URL",
          description: "Tap the three dots (...) or Share icon on Instagram and tap Copy Link.",
        },
        {
          title: "Paste URL Above",
          description: "Paste the Instagram link into SaveReel and click Download.",
        },
        {
          title: "Save to Device",
          description: "Download your 1080p MP4 Reel with audio directly to your camera roll or PC.",
        },
      ]}
      features={[
        { title: "1080p Full HD Quality", description: "Fetches the highest resolution stream available from Instagram." },
        { title: "Original Audio Kept", description: "Guarantees music and voice tracks are retained in the downloaded MP4." },
        { title: "Zero Credentials Needed", description: "We never ask for your Instagram password, token, or account details." },
        { title: "Mobile Optimized", description: "Works smoothly on iOS Safari and Android Chrome without app downloads." },
      ]}
      faqs={[
        {
          question: "How do I download Instagram Reels with audio?",
          answer:
            "Copy the Reel link from the Instagram app, paste it into SaveReel, and click Download. The downloaded MP4 contains the full video and audio merged.",
        },
        {
          question: "Can I download Reels from private Instagram accounts?",
          answer: "SaveReel only downloads from public profiles. Private posts cannot be accessed anonymously.",
        },
        {
          question: "Why do some downloaders fail on Instagram links?",
          answer:
            "Instagram frequently changes its media delivery URLs and requires modern browser headers. SaveReel uses up-to-date extractor protocols to ensure reliable fetching.",
        },
        {
          question: "Can I save Reels directly to my iPhone Photos app?",
          answer:
            "Yes. Once downloaded in Safari, tap the Downloads icon in the browser toolbar, open the file, tap the Share icon, and select 'Save Video'.",
        },
        {
          question: "Is it free to download Instagram Reels?",
          answer: "Yes, SaveReel is 100% free with no limits on how many public Reels you can save.",
        },
        {
          question: "Does SaveReel store copies of the videos I download?",
          answer: "No. Downloads are streamed directly and purged from temporary storage within 10 minutes.",
        },
      ]}
    />
  );
}
