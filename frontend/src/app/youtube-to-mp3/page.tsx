import type { Metadata } from "next";
import { SeoPageTemplate } from "@/components/SeoPageTemplate";

export const metadata: Metadata = {
  title: "YouTube to MP3 Converter - Free Audio | SaveReel.pro",
  description:
    "Convert and download YouTube videos to high-quality 192kbps/320kbps MP3 audio. Free, fast conversion with zero spam or software install.",
  alternates: {
    canonical: "https://savereel.pro/youtube-to-mp3",
  },
};

export default function YoutubeToMp3Page() {
  return (
    <SeoPageTemplate
      slug="youtube-to-mp3"
      badge="YouTube to MP3"
      title="YouTube to MP3 Converter - Extract High-Quality Audio"
      subtitle="Extract crystal-clear MP3 audio from any YouTube video, concert, podcast, or lecture in seconds with high fidelity."
      steps={[
        {
          title: "Copy Video URL",
          description: "Copy the link of the YouTube video you want to convert to audio.",
        },
        {
          title: "Paste URL",
          description: "Paste the URL into SaveReel and choose MP3 audio format.",
        },
        {
          title: "Download Audio",
          description: "Save your high-bitrate MP3 file ready for offline listening on any device.",
        },
      ]}
      features={[
        { title: "High Bitrate 192kbps+", description: "Encodes clean, crisp audio matching source master streams." },
        { title: "Universal Device Compatibility", description: "MP3 files play seamlessly on iOS, Android, PC, Mac, and car systems." },
        { title: "Fast Conversion", description: "Direct ffmpeg audio extraction without lengthy server queues." },
        { title: "Safe & Private", description: "Zero spyware, malware, or popup redirects." },
      ]}
      faqs={[
        {
          question: "What audio quality can I expect from YouTube to MP3?",
          answer: "SaveReel extracts audio at 192kbps, which matches the highest fidelity audio stream encoded on YouTube servers.",
        },
        {
          question: "Can I convert YouTube music videos on iPhone?",
          answer: "Yes, paste the link in Safari, tap Download MP3, and save the file to your Files or Music app.",
        },
        {
          question: "Is converting YouTube to MP3 safe?",
          answer: "Yes. SaveReel operates securely via HTTPS without executable files or adware.",
        },
        {
          question: "Can I download podcast and lecture audio?",
          answer: "Yes. Any public YouTube video up to 60 minutes can be converted into an MP3 file.",
        },
        {
          question: "Do I need an account to convert videos?",
          answer: "No account or registration is required.",
        },
        {
          question: "Is there an M4A option available?",
          answer: "Yes, SaveReel also supports original AAC/M4A audio container downloads.",
        },
      ]}
    />
  );
}
