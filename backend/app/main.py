import asyncio
import logging
import os
import shutil
import time
from contextlib import asynccontextmanager
from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from yt_dlp.utils import DownloadError, ExtractorError

from app.config import settings
from app.routes.info import router as info_router
from app.routes.download import router as download_router
from app.routes.health import router as health_router
from app.routes.public_config import router as public_router
from app.routes.admin import router as admin_router
from app.db.init_db import init_database
from app.services.file_cleaner import periodic_temp_cleanup_task, cleanup_expired_temp_files
from app.utils.errors import friendly_error, ErrorDetail

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s"
)
logger = logging.getLogger("savereel")


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Ensure temp download root exists
    os.makedirs(settings.TEMP_DIR, exist_ok=True)
    logger.info(f"SaveReel.pro backend started. Temp dir: {settings.TEMP_DIR}")

    # Verify ffmpeg is installed at startup and log warning if not
    ffmpeg_binary = shutil.which("ffmpeg")
    if ffmpeg_binary:
        logger.info(f"ffmpeg verified at: {ffmpeg_binary}")
    else:
        logger.warning(
            "WARNING: ffmpeg was NOT found in system PATH! "
            "Merging video/audio streams to MP4 and transcoding to MP3 will fail without ffmpeg."
        )

    # Startup check for configured cookies file
    if settings.COOKIES_FILE:
        if os.path.isfile(settings.COOKIES_FILE):
            age_days = (time.time() - os.path.getmtime(settings.COOKIES_FILE)) / 86400.0
            if age_days > 30.0:
                logger.warning(
                    f"WARNING: Configured COOKIES_FILE is {age_days:.1f} days old (older than 30 days). "
                    "Cookies may have expired or may fail for restricted media."
                )
            else:
                logger.info(f"Configured COOKIES_FILE verified ({age_days:.1f} days old).")
        else:
            logger.warning(
                f"WARNING: COOKIES_FILE is configured in .env ('{settings.COOKIES_FILE}') "
                "but the file does not exist on disk."
            )

    # Initialize SQLite database and seed initial research content
    await init_database()

    # Initial cleanup on boot
    cleanup_expired_temp_files(max_age_seconds=600)

    # Start periodic cleanup task
    cleanup_task = asyncio.create_task(periodic_temp_cleanup_task(interval_seconds=120))
    try:
        yield
    finally:
        cleanup_task.cancel()
        try:
            await cleanup_task
        except asyncio.CancelledError:
            pass
        logger.info("SaveReel.pro backend shutting down.")


app = FastAPI(
    title="SaveReel.pro API",
    description="High-performance video and audio extraction service powered by yt-dlp & ffmpeg for SaveReel.pro.",
    version="1.1.0",
    lifespan=lifespan
)

# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.allowed_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.exception_handler(HTTPException)
async def custom_http_exception_handler(request: Request, exc: HTTPException):
    if isinstance(exc.detail, ErrorDetail):
        return JSONResponse(
            status_code=exc.status_code,
            content=exc.detail.to_dict()
        )
    if isinstance(exc.detail, dict):
        return JSONResponse(
            status_code=exc.status_code,
            content=exc.detail
        )
    return JSONResponse(
        status_code=exc.status_code,
        content={"detail": exc.detail}
    )


# Global Exception Handlers for yt-dlp errors using friendly_error mapper
@app.exception_handler(DownloadError)
async def download_error_handler(request: Request, exc: DownloadError):
    status_code, friendly_msg = friendly_error(exc)
    content = friendly_msg.to_dict() if isinstance(friendly_msg, ErrorDetail) else {"detail": str(friendly_msg), "error_type": "DownloadError"}
    return JSONResponse(
        status_code=status_code,
        content=content
    )


@app.exception_handler(ExtractorError)
async def extractor_error_handler(request: Request, exc: ExtractorError):
    status_code, friendly_msg = friendly_error(exc)
    content = friendly_msg.to_dict() if isinstance(friendly_msg, ErrorDetail) else {"detail": str(friendly_msg), "error_type": "ExtractorError"}
    return JSONResponse(
        status_code=status_code,
        content=content
    )


# Mount routers
app.include_router(health_router)
app.include_router(info_router)
app.include_router(download_router)
app.include_router(public_router)
app.include_router(admin_router)


@app.get("/")
def root():
    return {
        "service": "SaveReel.pro API",
        "docs": "/docs",
        "health": "/api/health",
        "ffmpeg_installed": bool(shutil.which("ffmpeg"))
    }
