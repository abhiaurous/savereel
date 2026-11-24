import type { Metadata } from "next";
import { SeoPageTemplate } from "@/components/SeoPageTemplate";

export const metadata: Metadata = {
  title: "YouTube Video Downloader - Free 1080p MP4 | SaveReel.pro",
  description:
    "Free YouTube Video Downloader. Save YouTube videos in 1080p, 720p Full HD MP4 or extract audio with zero ads or software install.",
  alternates: {
    canonical: "https://savereel.pro/youtube-video-downloader",
  },
};

export default function YoutubeVideoDownloaderPage() {
  return (
    <SeoPageTemplate
      slug="youtube-video-downloader"
      badge="YouTube Downloader"
      title="Download YouTube Videos in Full HD 1080p & MP4"
      subtitle="Save your favorite YouTube videos, tutorials, and music clips in crisp 1080p Full HD MP4 or high-fidelity 192kbps MP3 audio with sound perfectly synced."
      steps={[
        {
          title: "Copy YouTube Link",
          description: "Copy the video URL from the browser address bar or tap the Share button in the YouTube app.",
        },
        {
          title: "Paste URL",
          description: "Paste the link into the SaveReel box above and click Download.",
        },
        {
          title: "Choose 1080p or MP3",
          description: "Select Full HD 1080p MP4 or high-bitrate MP3 audio and start your download immediately.",
        },
      ]}
      features={[
        { title: "True 1080p & 4K Quality", description: "Downloads the highest resolution available from the original video upload." },
        { title: "Synced Audio Included", description: "Guaranteed video and audio synchronization using ffmpeg merger." },
        { title: "No Software Required", description: "Runs completely online in your web browser across desktop and mobile." },
        { title: "Unlimited Downloads", description: "No daily caps, bandwidth throttles, or forced waiting timers." },
      ]}
      faqs={[
        {
          question: "How can I download YouTube videos in 1080p with audio?",
          answer:
            "Simply paste the YouTube video link above. SaveReel automatically fetches the 1080p video stream and merges the highest-quality audio track using ffmpeg so your file has perfect sound.",
        },
        {
          question: "Why do some other YouTube downloaders produce silent videos?",
          answer:
            "YouTube serves 1080p and higher video resolutions as separate video and audio streams. Without a merger like ffmpeg, other tools only download the video stream, resulting in silence. SaveReel automatically combines both streams.",
        },
        {
          question: "Can I download YouTube videos on my phone?",
          answer:
            "Yes. SaveReel is optimized for mobile browsers including Safari on iPhone and Chrome on Android without needing any app.",
        },
        {
          question: "Is it safe and virus-free to download YouTube videos here?",
          answer:
            "Yes. SaveReel has zero popups, zero malware, and does not require you to execute any executable files.",
        },
        {
          question: "Can I extract only the audio as an MP3?",
          answer:
            "Yes. Every YouTube video can be extracted directly as a standalone 192kbps MP3 audio file.",
        },
        {
          question: "What is the maximum video length supported?",
          answer: "SaveReel supports videos up to 60 minutes in duration.",
        },
      ]}
    />
  );
}
