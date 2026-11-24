import re
import urllib.parse


def sanitize_filename(name: str, default: str = "media", max_length: int = 80) -> str:
    """
    Sanitize a string to be safely used as a filename across all OSes.
    Removes reserved characters and control codes, clips length (max 80 chars), and enforces fallback.
    """
    if not name:
        return default

    # Remove Windows & Linux invalid filename characters: <>:"/\|?*
    cleaned = re.sub(r'[<>:"/\\|?*\x00-\x1f]', "", name)
    # Collapse multiple whitespaces
    cleaned = re.sub(r"\s+", " ", cleaned).strip(". ")

    if not cleaned:
        return default

    # Limit length to max_length (default 80)
    if len(cleaned) > max_length:
        cleaned = cleaned[:max_length].rstrip(". ")

    return cleaned or default


def build_content_disposition(filename: str) -> str:
    """
    Build RFC 5987 / RFC 6266 compliant Content-Disposition header.
    Includes both ASCII fallback and UTF-8 encoded filename.
    """
    ascii_name = re.sub(r"[^\x20-\x7E]", "_", filename).replace('"', '\\"')
    utf8_encoded = urllib.parse.quote(filename, encoding="utf-8")
    return f'attachment; filename="{ascii_name}"; filename*=UTF-8\'\'{utf8_encoded}'
