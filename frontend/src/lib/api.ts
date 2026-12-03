import { MediaInfo } from "./types";

export interface CustomApiError extends Error {
  code?: string;
  help_url?: string;
  local_download_url?: string;
}

export async function fetchMediaInfo(
  url: string,
  cookiesFile?: File | null,
  cookiesToken?: string | null
): Promise<MediaInfo> {
  let response: Response;

  if (cookiesFile) {
    const formData = new FormData();
    formData.append("url", url.trim());
    formData.append("cookies_file", cookiesFile);
    if (cookiesToken) {
      formData.append("cookies_token", cookiesToken);
    }

    response = await fetch("/api/info", {
      method: "POST",
      body: formData,
    });
  } else {
    response = await fetch("/api/info", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        url: url.trim(),
        ...(cookiesToken ? { cookies_token: cookiesToken } : {}),
      }),
    });
  }

  if (!response.ok) {
    let errorDetail = "Failed to fetch media details.";
    let errorCode: string | undefined;
    let helpUrl: string | undefined;
    let localDownloadUrl: string | undefined;

    try {
      const data = await response.json();
      errorCode = data?.code || data?.detail?.code;
      helpUrl = data?.help_url || data?.detail?.help_url;
      localDownloadUrl = data?.local_download_url || data?.detail?.local_download_url;

      if (typeof data?.detail === "string") {
        errorDetail = data.detail;
      } else if (typeof data?.message === "string") {
        errorDetail = data.message;
      } else if (data?.detail && typeof data.detail === "object") {
        errorDetail = data.detail.message || data.detail.detail || JSON.stringify(data.detail);
      }
    } catch {
      errorDetail = `Server error (${response.status}): ${response.statusText}`;
    }

    const error = new Error(errorDetail) as CustomApiError;
    error.code = errorCode;
    error.help_url = helpUrl;
    error.local_download_url = localDownloadUrl;
    throw error;
  }

  return response.json();
}

export function getDownloadUrl(
  url: string,
  options: {
    height?: number | null;
    formatId?: string;
    type?: "video" | "audio";
    audioFormat?: string;
    title?: string;
    cookiesToken?: string;
  }
): string {
  const params = new URLSearchParams({
    url: url.trim(),
    type: options.type || "video",
  });

  if (options.height !== undefined && options.height !== null) {
    params.set("height", options.height.toString());
  } else if (options.formatId) {
    params.set("format_id", options.formatId);
  }

  if (options.audioFormat) {
    params.set("audio_format", options.audioFormat);
  }

  if (options.title) {
    params.set("title", options.title.slice(0, 120));
  }

  if (options.cookiesToken) {
    params.set("cookies_token", options.cookiesToken);
  }

  return `/api/download?${params.toString()}`;
}

export function getDownloadZipUrl(
  url: string,
  height?: number | null,
  cookiesToken?: string
): string {
  const params = new URLSearchParams({
    url: url.trim(),
  });
  if (height !== undefined && height !== null) {
    params.set("height", height.toString());
  }
  if (cookiesToken) {
    params.set("cookies_token", cookiesToken);
  }
  return `/api/download-zip?${params.toString()}`;
}
