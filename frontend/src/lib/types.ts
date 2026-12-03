export interface FormatOption {
  format_id: string;
  raw_format_id: string;
  height?: number | null;
  audio_format?: string;
  label: string;
  resolution: string;
  ext: string;
  type: "video" | "audio";
  filesize: number | null;
  filesize_formatted: string;
  fps?: number | null;
}

export interface MediaInfo {
  platform: string;
  title: string;
  thumbnail: string | null;
  duration: number | null;
  duration_formatted?: string;
  uploader: string;
  formats: FormatOption[];
  url: string;
  original_url?: string;
  cookies_token?: string;
}

export interface ApiErrorResponse {
  code?: string;
  detail?: string;
  message?: string;
  help_url?: string;
  local_download_url?: string;
}

export type PlatformKey =
  | "youtube"
  | "shorts"
  | "instagram"
  | "tiktok"
  | "pinterest"
  | "facebook"
  | "twitter"
  | "unknown";
