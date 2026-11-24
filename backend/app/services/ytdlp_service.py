import asyncio
import os
import glob
import logging
import zipfile
from typing import Any, Dict, Optional, Tuple
from fastapi import HTTPException
import yt_dlp

from app.config import settings
from app.services.format_cleaner import clean_and_dedupe_formats
from app.utils.errors import friendly_error
from app.utils.sanitize import sanitize_filename

logger = logging.getLogger("savereel.ytdlp")

DEFAULT_USER_AGENT = (
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
    "AppleWebKit/537.36 (KHTML, like Gecko) "
    "Chrome/131.0.0.0 Safari/537.36"
)


def build_format(
    format_id: Optional[str] = None,
    height: Optional[int] = None,
    kind: str = "video"
) -> str:
    """
    Builds a robust format selector for yt-dlp that guarantees audio is merged.
    A video-only format must NEVER be downloaded alone.
    """
    if kind == "audio":
        return "bestaudio/best"

    if height:
        return (
            f"bestvideo[height<={height}][ext=mp4]+bestaudio[ext=m4a]/"
            f"bestvideo[height<={height}]+bestaudio/"
            f"best[height<={height}]"
        )

    if format_id and format_id != "best":
        return f"{format_id}+bestaudio[ext=m4a]/{format_id}+bestaudio/best"

    return "bestvideo+bestaudio/best"


def build_ytdlp_opts(
    url: str,
    media_type: str = "video",
    format_id: Optional[str] = None,
    height: Optional[int] = None,
    audio_format: Optional[str] = "mp3",
    output_dir: Optional[str] = None,
    cookiefile: Optional[str] = None
) -> Dict[str, Any]:
    """
    Build fine-tuned, platform-aware options for the yt-dlp Python API.
    Includes browser User-Agent, platform Referer, timeouts, retries,
    ffmpeg merging/transcoding, and optional cookies.
    """
    url_lower = url.lower()
    headers = {
        "User-Agent": DEFAULT_USER_AGENT,
        "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8",
        "Accept-Language": "en-US,en;q=0.9",
        "Sec-Fetch-Mode": "navigate",
    }

    # Per-platform Referer header customization
    if "facebook.com" in url_lower:
        headers["Referer"] = "https://www.facebook.com/"
    elif "twitter.com" in url_lower or "x.com" in url_lower:
        headers["Referer"] = "https://x.com/"
    elif "tiktok.com" in url_lower:
        headers["Referer"] = "https://www.tiktok.com/"
    elif "instagram.com" in url_lower:
        headers["Referer"] = "https://www.instagram.com/"

    opts: Dict[str, Any] = {
        "quiet": True,
        "no_warnings": True,
        "noplaylist": True,
        "extract_flat": False,
        "socket_timeout": 30,
        "retries": 3,
        "fragment_retries": 3,
        "http_headers": headers,
    }

    # Attempt browser TLS impersonation via curl-cffi if installed
    try:
        from yt_dlp.networking.impersonate import ImpersonateTarget
        opts["impersonate"] = ImpersonateTarget("chrome")
    except Exception:
        pass

    # Optional proxy routing
    if settings.PROXY_URL:
        opts["proxy"] = settings.PROXY_URL

    # Optional authentication cookies file
    if cookiefile and os.path.isfile(cookiefile):
        opts["cookiefile"] = cookiefile
    elif settings.COOKIES_FILE:
        if os.path.isfile(settings.COOKIES_FILE):
            opts["cookiefile"] = settings.COOKIES_FILE
        else:
            logger.warning(
                f"Configured COOKIES_FILE was not found: {settings.COOKIES_FILE}. "
                "Proceeding without cookies."
            )

    # Configure output parameters if downloading
    if output_dir:
        opts["outtmpl"] = os.path.join(output_dir, "%(title).80s.%(ext)s")
        opts["max_filesize"] = settings.MAX_FILESIZE_MB * 1024 * 1024

        if media_type == "audio":
            if (audio_format or "").lower() == "m4a":
                opts["format"] = "bestaudio[ext=m4a]/bestaudio/best"
                opts["postprocessors"] = [{
                    "key": "FFmpegExtractAudio",
                    "preferredcodec": "m4a",
                }]
            else:
                opts["format"] = "bestaudio/best"
                opts["postprocessors"] = [{
                    "key": "FFmpegExtractAudio",
                    "preferredcodec": "mp3",
                    "preferredquality": "192",
                }]
        else:
            # Video: ALWAYS use build_format to guarantee video+audio merged to MP4
            opts["format"] = build_format(format_id=format_id, height=height, kind="video")
            opts["merge_output_format"] = "mp4"
            opts["postprocessors"] = [{
                "key": "FFmpegVideoConvertor",
                "preferedformat": "mp4",
            }]
            opts["postprocessor_args"] = {
                "merger": ["-c:v", "copy", "-c:a", "aac"]
            }
    else:
        opts["skip_download"] = True

    return opts


def _extract_info_sync(url: str, cookiefile: Optional[str] = None) -> Dict[str, Any]:
    """Synchronous info extraction with yt-dlp."""
    opts = build_ytdlp_opts(url=url, cookiefile=cookiefile)

    try:
        with yt_dlp.YoutubeDL(opts) as ydl:
            info = ydl.extract_info(url, download=False)
            if not info:
                raise HTTPException(status_code=400, detail="Could not extract metadata from the provided URL.")
            return info
    except HTTPException:
        raise
    except Exception as e:
        status_code, friendly_msg = friendly_error(e)
        raise HTTPException(status_code=status_code, detail=friendly_msg)


async def extract_video_info(url: str, cookiefile: Optional[str] = None) -> Dict[str, Any]:
    """Extract and format video metadata asynchronously in a thread pool."""
    raw_info = await asyncio.to_thread(_extract_info_sync, url, cookiefile)

    # Resolve duration and enforce limit if known
    duration_sec = raw_info.get("duration")
    if duration_sec and isinstance(duration_sec, (int, float)):
        max_sec = settings.MAX_DURATION_MIN * 60
        if duration_sec > max_sec:
            raise HTTPException(
                status_code=400,
                detail=f"Video duration ({int(duration_sec // 60)}m) exceeds maximum allowed duration ({settings.MAX_DURATION_MIN}m)."
            )

    # Detect platform name
    extractor_key = (raw_info.get("extractor_key") or raw_info.get("extractor") or "unknown").lower()
    platform_map = {
        "youtube": "YouTube",
        "tiktok": "TikTok",
        "instagram": "Instagram",
        "pinterest": "Pinterest",
        "facebook": "Facebook",
        "twitter": "X (Twitter)",
    }
    platform = platform_map.get(extractor_key, extractor_key.capitalize())

    # Build thumbnails
    thumbnail = raw_info.get("thumbnail")
    if not thumbnail and raw_info.get("thumbnails"):
        thumbnail = raw_info["thumbnails"][-1].get("url")

    # Clean formats
    formats = clean_and_dedupe_formats(raw_info)

    title = raw_info.get("title") or "Video"
    uploader = raw_info.get("uploader") or raw_info.get("channel") or raw_info.get("creator") or "Unknown Creator"

    return {
        "platform": platform,
        "title": title,
        "thumbnail": thumbnail,
        "duration": duration_sec,
        "uploader": uploader,
        "formats": formats,
        "url": url,
    }


def _download_sync(
    url: str,
    format_id: Optional[str],
    height: Optional[int],
    media_type: str,
    audio_format: Optional[str],
    output_dir: str,
    cookiefile: Optional[str] = None
) -> Tuple[str, str, str]:
    """
    Synchronous download execution using yt-dlp Python API.
    Returns (file_path, filename, mime_type).
    """
    opts = build_ytdlp_opts(
        url=url,
        media_type=media_type,
        format_id=format_id,
        height=height,
        audio_format=audio_format,
        output_dir=output_dir,
        cookiefile=cookiefile
    )

    try:
        with yt_dlp.YoutubeDL(opts) as ydl:
            ydl.download([url])
    except HTTPException:
        raise
    except Exception as e:
        status_code, friendly_msg = friendly_error(e)
        raise HTTPException(status_code=status_code, detail=friendly_msg)

    # Locate the output file in output_dir (ignore temp/part files)
    candidates = [
        f for f in glob.glob(os.path.join(output_dir, "*"))
        if not f.endswith((".part", ".ytdl", ".temp", ".aria2"))
    ]

    if not candidates:
        raise HTTPException(status_code=500, detail="Downloaded media file could not be located on server.")

    # Select the primary finished file
    final_file = candidates[0]
    base_name = os.path.basename(final_file)
    name, ext = os.path.splitext(base_name)
    sanitized_name = f"{sanitize_filename(name, max_length=80)}{ext}"

    if media_type == "audio":
        mime_type = "audio/mp4" if ext.lower() == ".m4a" else "audio/mpeg"
    else:
        mime_type = "video/mp4"

    return final_file, sanitized_name, mime_type


async def download_media(
    url: str,
    format_id: Optional[str] = None,
    height: Optional[int] = None,
    media_type: str = "video",
    audio_format: Optional[str] = "mp3",
    output_dir: str = "",
    cookiefile: Optional[str] = None
) -> Tuple[str, str, str]:
    """Download media asynchronously in a thread pool."""
    return await asyncio.to_thread(
        _download_sync,
        url,
        format_id,
        height,
        media_type,
        audio_format,
        output_dir,
        cookiefile
    )


def _download_zip_sync(
    url: str,
    height: Optional[int],
    output_dir: str,
    cookiefile: Optional[str] = None
) -> Tuple[str, str]:
    """
    Downloads separate video-only and audio-only streams and packages them into
    an uncompressed ZIP file along with README.txt.
    Returns (zip_file_path, zip_filename).
    """
    # 1. Fetch title for naming
    info_opts = build_ytdlp_opts(url=url, cookiefile=cookiefile)
    try:
        with yt_dlp.YoutubeDL(info_opts) as ydl:
            meta = ydl.extract_info(url, download=False)
            raw_title = meta.get("title") or "video"
    except Exception:
        raw_title = "media"

    title_safe = sanitize_filename(raw_title, max_length=80)

    # 2. Download video-only stream
    v_opts = build_ytdlp_opts(url=url, cookiefile=cookiefile)
    v_format = f"bestvideo[height<={height}]/bestvideo" if height else "bestvideo/best"
    v_opts["format"] = v_format
    v_opts["skip_download"] = False
    v_opts["outtmpl"] = os.path.join(output_dir, "video.%(ext)s")
    v_opts["max_filesize"] = settings.MAX_FILESIZE_MB * 1024 * 1024

    # 3. Download audio-only stream
    a_opts = build_ytdlp_opts(url=url, cookiefile=cookiefile)
    a_opts["format"] = "bestaudio/best"
    a_opts["skip_download"] = False
    a_opts["outtmpl"] = os.path.join(output_dir, "audio.%(ext)s")
    a_opts["max_filesize"] = settings.MAX_FILESIZE_MB * 1024 * 1024

    try:
        # Download video
        with yt_dlp.YoutubeDL(v_opts) as ydl:
            ydl.download([url])

        # Download audio
        with yt_dlp.YoutubeDL(a_opts) as ydl:
            ydl.download([url])
    except Exception as e:
        status_code, friendly_msg = friendly_error(e)
        raise HTTPException(status_code=status_code, detail=friendly_msg)

    # Identify downloaded files in output_dir
    video_files = [f for f in glob.glob(os.path.join(output_dir, "video.*")) if not f.endswith((".part", ".ytdl"))]
    audio_files = [f for f in glob.glob(os.path.join(output_dir, "audio.*")) if not f.endswith((".part", ".ytdl"))]

    if not video_files:
        raise HTTPException(status_code=500, detail="Video stream could not be downloaded for ZIP creation.")
    if not audio_files:
        raise HTTPException(status_code=500, detail="Audio stream could not be downloaded for ZIP creation.")

    video_file = video_files[0]
    audio_file = audio_files[0]

    # 4. Create README.txt
    readme_path = os.path.join(output_dir, "README.txt")
    with open(readme_path, "w", encoding="utf-8") as f:
        f.write(
            "SaveReel - Separate Video & Audio Streams\n"
            "==========================================\n\n"
            "This ZIP archive contains the original unmerged video and audio streams:\n"
            f"- Video file: {os.path.basename(video_file)}\n"
            f"- Audio file: {os.path.basename(audio_file)}\n\n"
            "How to play:\n"
            "1. Open the video file in VLC Media Player or MPV.\n"
            "2. In VLC: Go to Audio -> Audio Track -> Open File... and select the audio file.\n\n"
            "How to merge into a single MP4 with ffmpeg:\n"
            f"   ffmpeg -i \"{os.path.basename(video_file)}\" -i \"{os.path.basename(audio_file)}\" -c copy \"{title_safe}.mp4\"\n"
        )

    # 5. Build ZIP (ZIP_STORED: no compression, since media streams are already compressed)
    zip_filename = f"{title_safe}.zip"
    zip_path = os.path.join(output_dir, zip_filename)

    with zipfile.ZipFile(zip_path, "w", compression=zipfile.ZIP_STORED) as zf:
        zf.write(video_file, arcname=os.path.basename(video_file))
        zf.write(audio_file, arcname=os.path.basename(audio_file))
        zf.write(readme_path, arcname="README.txt")

    return zip_path, zip_filename


async def download_zip(
    url: str,
    height: Optional[int] = None,
    output_dir: str = "",
    cookiefile: Optional[str] = None
) -> Tuple[str, str]:
    """Download separate video and audio streams and package into ZIP asynchronously."""
    return await asyncio.to_thread(_download_zip_sync, url, height, output_dir, cookiefile)
