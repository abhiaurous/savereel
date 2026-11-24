import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { siteConfig } from "@/config/site";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { OverlayManager } from "@/components/OverlayManager";
import { CookieConsent } from "@/components/CookieConsent";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.url),
  title: {
    default: `${siteConfig.shortName} - ${siteConfig.tagline}`,
    template: `%s | ${siteConfig.name}`,
  },
  description: siteConfig.description,
  keywords: [
    "SaveReel",
    "video downloader",
    "reels downloader",
    "YouTube downloader",
    "TikTok downloader",
    "MP4 1080p",
    "MP3 converter"
  ],
  openGraph: {
    type: "website",
    locale: "en_US",
    url: siteConfig.url,
    siteName: siteConfig.name,
    title: `${siteConfig.shortName} - ${siteConfig.tagline}`,
    description: siteConfig.description,
    images: [{ url: "/brand/og-image.png", width: 1200, height: 630, alt: siteConfig.name }],
  },
  twitter: {
    card: "summary_large_image",
    title: `${siteConfig.shortName} - ${siteConfig.tagline}`,
    description: siteConfig.description,
    images: ["/brand/og-image.png"],
  },
  icons: {
    icon: "/favicon.ico",
    apple: "/brand/apple-touch-icon.png",
  },
  manifest: "/site.webmanifest",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={inter.variable} suppressHydrationWarning>
      <body className="min-h-screen flex flex-col bg-bg text-text antialiased selection:bg-accent selection:text-white">
        <Navbar />
        <div className="flex-1">{children}</div>
        <Footer />
        <OverlayManager />
        <CookieConsent />
      </body>
    </html>
  );
}
