import type { Metadata } from "next";
import { SeoPageTemplate } from "@/components/SeoPageTemplate";

export const metadata: Metadata = {
  title: "Twitter Video Downloader - Free X MP4 | SaveReel.pro",
  description:
    "Download Twitter (X) videos and GIFs in HD 1080p MP4. Free online video downloader for tweets. Fast, easy, and works across mobile and desktop.",
  alternates: {
    canonical: "https://savereel.pro/twitter-video-downloader",
  },
};

export default function TwitterVideoDownloaderPage() {
  return (
    <SeoPageTemplate
      slug="twitter-video-downloader"
      badge="Twitter / X Downloader"
      title="Twitter (X) Video Downloader - Save HD MP4 & GIFs"
      subtitle="Download videos, breaking news clips, and animated GIFs from X (formerly Twitter) in high-definition MP4 with zero quality loss."
      steps={[
        {
          title: "Copy Tweet URL",
          description: "Click the Share button on the tweet and select Copy Link to Tweet.",
        },
        {
          title: "Paste URL",
          description: "Paste the twitter.com or x.com link into SaveReel and click Download.",
        },
        {
          title: "Select Quality",
          description: "Pick your desired video resolution (1080p, 720p, 480p) and save the MP4.",
        },
      ]}
      features={[
        { title: "Twitter & X.com Support", description: "Supports both traditional twitter.com links and modern x.com post URLs." },
        { title: "GIFs Saved as MP4", description: "Twitter GIFs are animated MP4 files which you can save in high quality." },
        { title: "Bitrate Quality Ladder", description: "Choose between multiple bitrate options to balance quality and file size." },
        { title: "No Account Required", description: "Save public tweets without logging in or connecting your Twitter account." },
      ]}
      faqs={[
        {
          question: "How do I download videos and GIFs from X (Twitter)?",
          answer:
            "Copy the tweet's link using the Share button, paste it into SaveReel, and select your preferred quality. The file will download immediately as an MP4.",
        },
        {
          question: "Why are Twitter GIFs downloaded as MP4 files?",
          answer:
            "X (Twitter) automatically converts all uploaded GIFs into lightweight, looping MP4 video files to optimize playback speed. SaveReel downloads this crisp source MP4.",
        },
        {
          question: "Does SaveReel support x.com and mobile.twitter.com links?",
          answer: "Yes. SaveReel seamlessly handles x.com, twitter.com, mobile.twitter.com, and sharing redirect URLs.",
        },
        {
          question: "Can I download Twitter videos on iPhone and Android?",
          answer: "Yes. SaveReel runs directly inside mobile web browsers without needing third-party apps.",
        },
        {
          question: "Can I download videos from private Twitter accounts?",
          answer: "No. Videos from protected or private accounts cannot be extracted anonymously.",
        },
        {
          question: "Is it free to use this Twitter video downloader?",
          answer: "Yes, SaveReel is 100% free with unlimited downloads.",
        },
      ]}
    />
  );
}
