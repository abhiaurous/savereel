import React from "react";
import Link from "next/link";

export interface LogoProps {
  variant?: "full" | "icon" | "wordmark";
  size?: "sm" | "md" | "lg" | number;
  theme?: "light" | "dark" | "auto";
  asLink?: boolean;
  href?: string;
  className?: string;
}

export function LogoIcon({
  size = 32,
  theme = "auto",
  className = "",
}: {
  size?: number;
  theme?: "light" | "dark" | "auto";
  className?: string;
}) {
  const containerClass =
    theme === "light"
      ? "fill-[#4F46E5]"
      : theme === "dark"
      ? "fill-[#6366F1]"
      : "fill-[#4F46E5] dark:fill-[#6366F1]";

  return (
    <svg
      viewBox="0 0 48 48"
      width={size}
      height={size}
      className={`shrink-0 transition-colors ${className}`}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-label="SaveReel Logo Icon"
    >
      {/* Rounded Square Container */}
      <rect width="48" height="48" rx="12" className={containerClass} />

      {/* Play Triangle */}
      <path
        d="M18.5 12.2C18.5 11.4 19.4 10.9 20.1 11.3L28.6 16.1C29.3 16.5 29.3 17.5 28.6 17.9L20.1 22.7C19.4 23.1 18.5 22.6 18.5 21.8V12.2Z"
        fill="#FFFFFF"
      />

      {/* Downward Download Arrow */}
      <path
        d="M24 25.5V35.5M18 30.5L24 36.5L30 30.5"
        stroke="#FFFFFF"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function Wordmark({
  theme = "auto",
  className = "",
  fontSize = "text-xl",
}: {
  theme?: "light" | "dark" | "auto";
  className?: string;
  fontSize?: string;
}) {
  const primaryTextClass =
    theme === "light"
      ? "text-[#0F172A]"
      : theme === "dark"
      ? "text-[#F1F5F9]"
      : "text-[#0F172A] dark:text-[#F1F5F9]";

  const accentClass =
    theme === "light"
      ? "text-[#4F46E5]"
      : theme === "dark"
      ? "text-[#6366F1]"
      : "text-[#4F46E5] dark:text-[#6366F1]";

  return (
    <span
      className={`font-semibold tracking-tight select-none font-sans ${primaryTextClass} ${fontSize} ${className}`}
    >
      SaveReel
      <span className={`font-normal ml-[1px] ${accentClass}`}>.pro</span>
    </span>
  );
}

export default function Logo({
  variant = "full",
  size = "md",
  theme = "auto",
  asLink = true,
  href = "/",
  className = "",
}: LogoProps) {
  // Size mappings
  let iconSize = 32;
  let wordmarkClass = "text-xl";

  if (typeof size === "number") {
    iconSize = size;
    wordmarkClass = size < 24 ? "text-sm" : size < 36 ? "text-lg" : "text-2xl";
  } else {
    switch (size) {
      case "sm":
        iconSize = 24;
        wordmarkClass = "text-base";
        break;
      case "md":
        iconSize = 32;
        wordmarkClass = "text-xl";
        break;
      case "lg":
        iconSize = 40;
        wordmarkClass = "text-2xl";
        break;
    }
  }

  const content = (
    <div
      className={`inline-flex items-center gap-2.5 transition-opacity hover:opacity-90 ${className}`}
    >
      {variant !== "wordmark" && (
        <LogoIcon size={iconSize} theme={theme} />
      )}
      {variant !== "icon" && (
        <Wordmark theme={theme} fontSize={wordmarkClass} />
      )}
    </div>
  );

  if (asLink) {
    return (
      <Link href={href} aria-label="SaveReel.pro Home">
        {content}
      </Link>
    );
  }

  return content;
}
