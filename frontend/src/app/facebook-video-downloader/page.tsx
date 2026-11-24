import type { Metadata } from "next";
import { SeoPageTemplate } from "@/components/SeoPageTemplate";

export const metadata: Metadata = {
  title: "Facebook Video Downloader - Free HD MP4 | SaveReel.pro",
  description:
    "Download Facebook videos, Watch clips, and Reels in Full HD 1080p MP4. Free online FB video saver. Fast, secure, and works on all devices.",
  alternates: {
    canonical: "https://savereel.pro/facebook-video-downloader",
  },
};

export default function FacebookVideoDownloaderPage() {
  return (
    <SeoPageTemplate
      slug="facebook-video-downloader"
      badge="Facebook Downloader"
      title="Facebook Video Downloader - Save Public Videos in HD"
      subtitle="Download public Facebook videos, Facebook Watch streams, and Facebook Reels in 1080p Full HD MP4 or audio format without hassle."
      steps={[
        {
          title: "Copy Facebook Link",
          description: "Click the Share button on the Facebook post and select Copy Link.",
        },
        {
          title: "Paste URL",
          description: "Paste the facebook.com or fb.watch link into the search field.",
        },
        {
          title: "Download HD Video",
          description: "Select HD 1080p or SD quality and save the video file directly.",
        },
      ]}
      features={[
        { title: "HD 1080p & 720p Options", description: "Download in crystal-clear High Definition whenever available." },
        { title: "Facebook Watch & Reels", description: "Full support for FB Watch clips, live replay videos, and Reels." },
        { title: "Clean MP4 Output", description: "Universal MP4 format compatible with all media players and editors." },
        { title: "Safe & Free", description: "No intrusive software, adware, or personal credentials required." },
      ]}
      faqs={[
        {
          question: "Can I download Facebook videos in full 1080p HD?",
          answer:
            "Yes, if the original creator uploaded the video in HD, SaveReel will offer 1080p or 720p HD MP4 download options.",
        },
        {
          question: "Can I download private Facebook videos or closed group posts?",
          answer: "No. Online downloaders can only access public posts, public pages, and public group videos.",
        },
        {
          question: "How do I get the video URL from Facebook mobile app?",
          answer: "Tap the Share button below the video, then tap 'Copy Link'. You can also tap the three dots (...) and tap 'Copy link'.",
        },
        {
          question: "Does SaveReel support fb.watch short links?",
          answer: "Yes, fb.watch links are fully supported and automatically resolved.",
        },
        {
          question: "Can I convert Facebook videos to MP3 audio?",
          answer: "Yes, select the MP3 audio download option to extract the audio track.",
        },
        {
          question: "Is there a limit on file size?",
          answer: "SaveReel supports downloads up to 500MB and video durations up to 60 minutes.",
        },
      ]}
    />
  );
}
