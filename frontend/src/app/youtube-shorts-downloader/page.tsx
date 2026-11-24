import type { Metadata } from "next";
import { SeoPageTemplate } from "@/components/SeoPageTemplate";

export const metadata: Metadata = {
  title: "YouTube Shorts Downloader - Free HD MP4 | SaveReel.pro",
  description:
    "Download YouTube Shorts in crisp 1080p Full HD MP4. Fast, free, mobile-friendly vertical video saver. No apps or sign-up needed.",
  alternates: {
    canonical: "https://savereel.pro/youtube-shorts-downloader",
  },
};

export default function YoutubeShortsDownloaderPage() {
  return (
    <SeoPageTemplate
      slug="youtube-shorts-downloader"
      badge="YouTube Shorts"
      title="YouTube Shorts Downloader - Save Shorts in 1080p"
      subtitle="Download vertical YouTube Shorts directly to your iPhone or Android gallery in full 1080p HD without watermarks."
      steps={[
        {
          title: "Copy Shorts Link",
          description: "Tap the Share button on any YouTube Short and choose Copy Link.",
        },
        {
          title: "Paste URL",
          description: "Paste the youtube.com/shorts/... link into the input box.",
        },
        {
          title: "Save to Gallery",
          description: "Click Download to save the vertical MP4 file directly to your camera roll.",
        },
      ]}
      features={[
        { title: "Vertical 9:16 Format", description: "Preserves native full-screen vertical resolution for mobile displays." },
        { title: "No Watermarks", description: "Save clean video without logos or user handles stamped onto the footage." },
        { title: "Save Audio Only", description: "Extract trending background sounds and voiceovers as MP3 files." },
        { title: "Instant Mobile Download", description: "Tap once to download directly into your device's photo gallery." },
      ]}
      faqs={[
        {
          question: "How do I download YouTube Shorts directly to my phone gallery?",
          answer:
            "Copy the Short link from the YouTube app, paste it into SaveReel on Safari or Chrome, and tap Download. On iPhone, tap the Share icon in Safari and select 'Save Video' to add it to your Photos app.",
        },
        {
          question: "Will there be a watermark on the downloaded YouTube Short?",
          answer: "No. SaveReel retrieves the original high-resolution video stream directly from YouTube without adding watermarks.",
        },
        {
          question: "Can I extract just the background music from a Short?",
          answer: "Yes, select the MP3 audio option to download just the audio track.",
        },
        {
          question: "Can I download Shorts in 1080p resolution?",
          answer: "Yes, if the creator uploaded the Short in 1080p, SaveReel will download it in native 1080p.",
        },
        {
          question: "Do I need to install any app to download Shorts?",
          answer: "No apps or browser extensions are required. Everything works directly in your web browser.",
        },
        {
          question: "Are there any limits on how many Shorts I can download?",
          answer: "No, you can download as many public YouTube Shorts as you like completely free.",
        },
      ]}
    />
  );
}
