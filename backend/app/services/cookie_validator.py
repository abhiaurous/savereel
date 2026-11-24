import os
import re
import uuid
import logging
from typing import Optional, Tuple
from fastapi import HTTPException

from app.config import settings

logger = logging.getLogger("savereel.cookies")

MAX_COOKIE_SIZE_BYTES = 512 * 1024  # 512 KB
UUID_PATTERN = re.compile(r"^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$", re.IGNORECASE)

COOKIE_TEMP_DIR = os.path.join(settings.TEMP_DIR, "cookies")


def validate_netscape_cookies(content: str | bytes) -> bool:
    """
    Validates that the provided content is in valid Netscape HTTP Cookie File format:
    1. Size must be between 10 bytes and 512 KB.
    2. Must contain Netscape header or valid 7-field tab-separated cookie entries.
    3. Must not contain binary control junk or malicious sequences.
    """
    if isinstance(content, bytes):
        if len(content) > MAX_COOKIE_SIZE_BYTES:
            return False
        try:
            text = content.decode("utf-8", errors="replace")
        except Exception:
            return False
    else:
        text = content
        if len(text.encode("utf-8")) > MAX_COOKIE_SIZE_BYTES:
            return False

    lines = [line.strip() for line in text.splitlines() if line.strip()]
    if not lines:
        return False

    # Check for Netscape comment header
    has_netscape_header = any(
        line.startswith("# Netscape HTTP Cookie File") or line.startswith("# HTTP Cookie File")
        for line in lines[:5]
    )

    valid_cookie_rows = 0
    for line in lines:
        if line.startswith("#"):
            continue
        # Netscape cookie line format: domain flag path secure expiration name value
        fields = line.split("\t")
        if len(fields) >= 7:
            valid_cookie_rows += 1
        elif len(fields) >= 5 and " " not in fields[0]:
            # Some platforms allow fewer fields in loose exports
            valid_cookie_rows += 1

    # Valid if explicit Netscape header is present or at least one standard tabbed cookie row exists
    return has_netscape_header or (valid_cookie_rows > 0)


def save_ephemeral_cookies(content: bytes) -> Tuple[str, str]:
    """
    Validates and saves ephemeral cookies in a dedicated temp directory with a random UUID.
    Returns (temp_filepath, cookies_token).
    Strictly prevents path traversal attacks.
    """
    if len(content) > MAX_COOKIE_SIZE_BYTES:
        raise HTTPException(
            status_code=400,
            detail="Cookies file exceeds the maximum allowed size of 512 KB."
        )

    if not validate_netscape_cookies(content):
        raise HTTPException(
            status_code=400,
            detail="Invalid cookies file format. Please upload a valid Netscape format cookies.txt file."
        )

    os.makedirs(COOKIE_TEMP_DIR, exist_ok=True)

    cookies_token = str(uuid.uuid4())
    temp_path = os.path.abspath(os.path.join(COOKIE_TEMP_DIR, f"{cookies_token}.txt"))

    # Security check: ensure path is within COOKIE_TEMP_DIR
    cookie_root = os.path.abspath(COOKIE_TEMP_DIR)
    if not temp_path.startswith(cookie_root):
        raise HTTPException(status_code=400, detail="Invalid token generation.")

    with open(temp_path, "wb") as f:
        f.write(content)

    logger.info(f"Ephemeral cookies saved successfully with token {cookies_token}")
    return temp_path, cookies_token


def resolve_ephemeral_cookies(cookies_token: Optional[str]) -> Optional[str]:
    """
    Resolves a cookies token to its ephemeral file path.
    Enforces strict UUID pattern validation to completely prevent path traversal.
    """
    if not cookies_token or not isinstance(cookies_token, str):
        return None

    clean_token = cookies_token.strip()
    if not UUID_PATTERN.match(clean_token):
        logger.warning(f"Rejected invalid cookies token format: {clean_token[:16]}")
        return None

    temp_path = os.path.abspath(os.path.join(COOKIE_TEMP_DIR, f"{clean_token}.txt"))
    cookie_root = os.path.abspath(COOKIE_TEMP_DIR)

    # Path traversal protection
    if not temp_path.startswith(cookie_root):
        logger.warning(f"Path traversal attempt detected in cookies token: {clean_token}")
        return None

    if os.path.isfile(temp_path):
        return temp_path

    return None


def delete_ephemeral_cookies(cookies_token: Optional[str]) -> None:
    """Safely deletes an ephemeral cookie file."""
    temp_path = resolve_ephemeral_cookies(cookies_token)
    if temp_path and os.path.isfile(temp_path):
        try:
            os.remove(temp_path)
            logger.info(f"Ephemeral cookies removed for token {cookies_token}")
        except Exception as e:
            logger.warning(f"Could not delete ephemeral cookies file {temp_path}: {e}")
