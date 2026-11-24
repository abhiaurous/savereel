#!/usr/bin/env python3
"""
SaveReel.pro Daily yt-dlp Auto-Updater
------------------------------------
Executes a daily check and upgrade for yt-dlp to maintain compatibility
with evolving video platform protocols (YouTube, TikTok, Instagram, etc.).

Usage:
    python update_ytdlp.py
Or add to crontab:
    0 3 * * * /path/to/venv/bin/python /path/to/savereel/update_ytdlp.py >> /var/log/ytdlp-updater.log 2>&1
"""

import sys
import subprocess
import logging
from datetime import datetime

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(message)s"
)
logger = logging.getLogger("ytdlp_updater")


def get_current_version() -> str:
    try:
        import yt_dlp
        return getattr(yt_dlp.version, "__version__", "unknown")
    except ImportError:
        return "not installed"


def update_ytdlp() -> bool:
    prev_version = get_current_version()
    logger.info(f"Current yt-dlp version: {prev_version}")
    logger.info("Checking PyPI for latest yt-dlp release...")

    cmd = [sys.executable, "-m", "pip", "install", "--upgrade", "yt-dlp"]
    try:
        result = subprocess.run(cmd, capture_output=True, text=True, check=True)
        logger.info(result.stdout.strip())

        # Re-check version
        new_version_cmd = [sys.executable, "-c", "import yt_dlp; print(yt_dlp.version.__version__)"]
        ver_result = subprocess.run(new_version_cmd, capture_output=True, text=True, check=True)
        new_version = ver_result.stdout.strip()

        if prev_version != new_version:
            logger.info(f"Successfully updated yt-dlp: {prev_version} -> {new_version}")
        else:
            logger.info(f"yt-dlp is already up to date ({new_version}).")
        return True
    except subprocess.CalledProcessError as e:
        logger.error(f"Failed to update yt-dlp: {e.stderr or e.stdout}")
        return False
    except Exception as e:
        logger.error(f"Unexpected error updating yt-dlp: {e}")
        return False


if __name__ == "__main__":
    logger.info(f"Starting scheduled yt-dlp update check on {datetime.now().isoformat()}")
    success = update_ytdlp()
    sys.exit(0 if success else 1)
