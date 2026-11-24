import type { Metadata } from "next";
import { SeoPageTemplate } from "@/components/SeoPageTemplate";

export const metadata: Metadata = {
  title: "Pinterest Video Downloader - Free HD MP4 | SaveReel.pro",
  description:
    "Download Pinterest videos, Idea Pins, and clips in crisp 1080p HD MP4. Free online Pinterest pin saver for iPhone, Android, and PC.",
  alternates: {
    canonical: "https://savereel.pro/pinterest-video-downloader",
  },
};

export default function PinterestVideoDownloaderPage() {
  return (
    <SeoPageTemplate
      slug="pinterest-video-downloader"
      badge="Pinterest Downloader"
      title="Pinterest Video Downloader - Save Pins in HD MP4"
      subtitle="Save DIY tutorials, aesthetic clips, recipes, and Idea Pins from Pinterest in high definition 1080p MP4 directly to your device."
      steps={[
        {
          title: "Copy Pin Link",
          description: "Click the Share button on any Pinterest pin or copy the pin.it URL.",
        },
        {
          title: "Paste into SaveReel",
          description: "Paste the Pinterest link into the search bar above.",
        },
        {
          title: "Save HD Video",
          description: "Click Download to save the MP4 video file to your computer or phone.",
        },
      ]}
      features={[
        { title: "Supports pin.it & Web URLs", description: "Seamlessly resolves short share links and full desktop Pinterest URLs." },
        { title: "1080p High Definition", description: "Extracts the highest bitrate video source available on Pinterest." },
        { title: "Idea Pins & GIFs", description: "Download animated video pins, loops, and Idea Pin video segments." },
        { title: "No Registration", description: "Download instantly without creating an account or logging in." },
      ]}
      faqs={[
        {
          question: "How do I save a Pinterest video to my phone gallery?",
          answer:
            "Copy the pin link, paste it into SaveReel in Safari or Chrome, and click Download. On mobile devices, save the resulting MP4 file to your photo library.",
        },
        {
          question: "Does SaveReel support pin.it short links?",
          answer: "Yes, SaveReel automatically resolves short pin.it links to the full canonical pin and extracts the video stream.",
        },
        {
          question: "Can I download pins from private or secret boards?",
          answer: "No. SaveReel only downloads public pins. Secret boards require account authentication which is not accessible publicly.",
        },
        {
          question: "Can I download Idea Pins with audio?",
          answer: "Yes, video Idea Pins that include sound are downloaded with the complete audio track preserved.",
        },
        {
          question: "Is it free to download Pinterest videos?",
          answer: "Yes, SaveReel is completely free with no limits.",
        },
        {
          question: "What video format will the downloaded pin be?",
          answer: "Videos are saved in universally compatible MP4 format.",
        },
      ]}
    />
  );
}
