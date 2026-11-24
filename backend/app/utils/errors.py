import logging
from typing import Optional, Tuple, Union

logger = logging.getLogger("savereel.errors")

TRACKING_PARAM_NAMES = {
    "utm_source",
    "utm_medium",
    "utm_campaign",
    "utm_term",
    "utm_content",
    "share_id",
    "rdt",
    "ref",
    "ref_source",
    "si",
    "fbclid",
    "igsh",
    "feature",
    "context",
    "app",
    "cid",
}


class ErrorDetail(str):
    """
    String subclass holding structured error attributes (code, help_url, etc.)
    Passes string operations like .lower() and 'x' in msg seamlessly,
    while offering structured dict serialization for FastAPI JSON responses.
    """
    code: Optional[str]
    help_url: Optional[str]
    local_download_url: Optional[str]

    def __new__(
        cls,
        content: str,
        code: Optional[str] = None,
        help_url: Optional[str] = None,
        local_download_url: Optional[str] = None
    ):
        instance = super().__new__(cls, content)
        instance.code = code
        instance.help_url = help_url
        instance.local_download_url = local_download_url
        return instance

    def to_dict(self):
        result = {
            "detail": str(self),
            "message": str(self),
        }
        if self.code:
            result["code"] = self.code
        if self.help_url:
            result["help_url"] = self.help_url
        if self.local_download_url:
            result["local_download_url"] = self.local_download_url
        return result


def friendly_error(exc: Exception) -> Tuple[int, Union[str, ErrorDetail]]:
    """
    Logs the FULL yt-dlp exception server-side (including stack trace and raw message)
    and maps the error to an HTTP status code and a clear, specific message with error code.
    """
    from fastapi import HTTPException
    if isinstance(exc, HTTPException):
        if isinstance(exc.detail, ErrorDetail):
            return exc.status_code, exc.detail
        return exc.status_code, str(exc.detail)

    err_str = str(exc)
    logger.error(
        f"yt-dlp extraction failure: {err_str}",
        exc_info=True,
        extra={"error_type": type(exc).__name__}
    )

    lower = err_str.lower()

    # 1. Missing ffmpeg
    if any(k in lower for k in ["ffmpeg is not installed", "ffmpeg not found", "ffprobe not found", "postprocessing: ffmpeg"]):
        return 500, ErrorDetail(
            "ffmpeg is not installed or not found in system PATH. Video/audio merging requires ffmpeg on the server.",
            code="ffmpeg_missing"
        )

    # 2. Login or Account authentication required
    if any(k in lower for k in [
        "account authentication is required",
        "the web client only works when logged-in",
        "login required",
        "account required",
        "use --cookies",
        "use --cookies-from-browser",
        "--netrc",
        "confirm your age",
        "sign in to confirm your age",
    ]):
        msg = (
            "Account authentication or login is required to access this media. "
            "The platform has restricted anonymous public viewing. A cookies file can be configured to access this content."
        )
        return 403, ErrorDetail(
            msg,
            code="login_required",
            help_url="/how-to-export-cookies",
            local_download_url="/local-download"
        )

    # 3. HTTP 403 / 429 Blocked or Bot Challenge
    if any(k in lower for k in [
        "http error 403: blocked",
        "http error 403: forbidden",
        "http error 429",
        "too many requests",
        "rate limit",
        "bot verification",
        "sign in to confirm you're not a bot",
        "cloudflare",
        "challenge",
    ]):
        status = 429 if "429" in lower or "too many requests" in lower or "rate limit" in lower else 403
        return status, ErrorDetail(
            "Access blocked or rate-limited by the platform (HTTP 403/429). "
            "Automated bot protection was triggered by the platform. Please try again later or use a proxy.",
            code="rate_limited" if status == 429 else "blocked"
        )

    # 4. Private / Password protected
    if any(k in lower for k in [
        "private video",
        "is private",
        "this account is private",
        "only followers",
        "password",
        "requires a password",
    ]):
        return 403, ErrorDetail(
            "This video is private, password-protected, or restricted by the creator.",
            code="private_content"
        )

    # 5. Embed-restricted
    if any(k in lower for k in [
        "embedding is disabled",
        "not allowed to be embedded",
        "playback on other websites has been disabled",
        "who has blocked it on copyright grounds",
        "embed-restricted",
    ]):
        return 403, ErrorDetail(
            "Playback or embedding has been restricted on external sites by the video owner or copyright holder.",
            code="embed_restricted"
        )

    # 6. Geo-restricted
    if any(k in lower for k in ["geo-restricted", "not available in your country", "blocked in your region"]):
        return 403, ErrorDetail(
            "This content is geographically restricted and unavailable in this server's region.",
            code="geo_restricted"
        )

    # 7. Removed or Unavailable (404)
    if any(k in lower for k in ["video unavailable", "removed by the uploader", "has been deleted", "does not exist", "http error 404"]):
        return 404, ErrorDetail(
            "This video has been deleted, removed, or cannot be found.",
            code="not_found"
        )

    # 8. Unsupported URL
    if any(k in lower for k in ["unsupported url", "is not a valid url", "no video formats found", "no media found"]):
        return 400, ErrorDetail(
            "The provided link is not a recognized or supported public media URL. Supported platforms: YouTube, YouTube Shorts, Instagram Reels, TikTok, Pinterest, Facebook, and X (Twitter).",
            code="unsupported_url"
        )

    # Specific informative fallback: surface the descriptive last line of yt-dlp error
    last_line = ""
    for line in reversed(err_str.splitlines()):
        line_clean = line.strip()
        if line_clean and not line_clean.startswith("Traceback") and not line_clean.startswith("File "):
            if line_clean.startswith("ERROR: "):
                line_clean = line_clean[7:]
            last_line = line_clean
            break

    fallback_msg = last_line if last_line else "Unable to extract media from this URL."
    return 400, ErrorDetail(fallback_msg, code="extraction_failed")


def map_ytdlp_error(err_str: str) -> Tuple[int, Union[str, ErrorDetail]]:
    """Backward-compatible wrapper passing string as an Exception."""
    return friendly_error(Exception(err_str))
