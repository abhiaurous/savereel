import os
import time
import logging
import shutil
import yt_dlp
from typing import Optional
from fastapi import APIRouter

from app.config import settings

logger = logging.getLogger("savereel.health")
router = APIRouter(prefix="/api", tags=["health"])


@router.get("/health")
def health_check():
    ffmpeg_binary = shutil.which("ffmpeg")

    cookies_configured = False
    cookies_age_days: Optional[float] = None

    if settings.COOKIES_FILE and os.path.isfile(settings.COOKIES_FILE):
        cookies_configured = True
        try:
            mtime = os.path.getmtime(settings.COOKIES_FILE)
            age = (time.time() - mtime) / 86400.0
            cookies_age_days = round(age, 1)
            if age > 30.0:
                logger.warning(
                    f"COOKIES_FILE '{settings.COOKIES_FILE}' is {cookies_age_days} days old (>30 days). "
                    "Cookies may be expired."
                )
        except Exception as e:
            logger.warning(f"Could not compute cookies file age: {e}")

    return {
        "status": "ok",
        "ytdlp_version": yt_dlp.version.__version__,
        "ffmpeg": bool(ffmpeg_binary),
        "cookies_configured": cookies_configured,
        "cookies_age_days": cookies_age_days,
    }
