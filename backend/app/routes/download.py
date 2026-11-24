import os
import uuid
import shutil
import asyncio
from typing import Optional
from fastapi import APIRouter, BackgroundTasks, HTTPException, Query, Request
from fastapi.responses import FileResponse

from app.config import settings
from app.services.validator import validate_url
from app.services.rate_limiter import check_rate_limit
from app.services.file_cleaner import remove_temp_directory
from app.services.cookie_validator import resolve_ephemeral_cookies, delete_ephemeral_cookies
from app.services.ytdlp_service import download_media, download_zip
from app.utils.sanitize import build_content_disposition

router = APIRouter(prefix="/api", tags=["download"])

# Semaphore to prevent server overload from simultaneous ZIP packaging
zip_semaphore = asyncio.Semaphore(3)


@router.get("/download")
async def download_file(
    request: Request,
    background_tasks: BackgroundTasks,
    url: str = Query(..., description="Public video URL"),
    format_id: Optional[str] = Query(None, description="Optional raw yt-dlp format ID"),
    height: Optional[int] = Query(None, description="Target video height (e.g. 1080, 720)"),
    type: Optional[str] = Query("video", pattern="^(video|audio)$", description="Type: video or audio"),
    audio_format: Optional[str] = Query("mp3", pattern="^(mp3|m4a)$", description="Audio format: mp3 or m4a"),
    cookies_token: Optional[str] = Query(None, description="Optional ephemeral cookies session token")
):
    # Enforce rate limit
    check_rate_limit(request)

    # Enforce URL validity & SSRF check
    safe_url = validate_url(url)

    media_type = (type or "video").lower()

    # Verify ffmpeg is available on server
    if not shutil.which("ffmpeg"):
        raise HTTPException(status_code=500, detail="ffmpeg is not installed on the server")

    # Resolve ephemeral cookie file if token provided
    cookie_path = resolve_ephemeral_cookies(cookies_token) if cookies_token else None

    # Create isolated UUID directory for this download
    task_id = str(uuid.uuid4())
    task_temp_dir = os.path.join(settings.TEMP_DIR, task_id)
    os.makedirs(task_temp_dir, exist_ok=True)

    try:
        file_path, sanitized_name, mime_type = await download_media(
            url=safe_url,
            format_id=format_id,
            height=height,
            media_type=media_type,
            audio_format=audio_format,
            output_dir=task_temp_dir,
            cookiefile=cookie_path
        )
    except Exception:
        # If download fails before returning response, clean up immediately
        remove_temp_directory(task_temp_dir)
        if cookies_token:
            delete_ephemeral_cookies(cookies_token)
        raise

    # Schedule cleanup of the temp directory and ephemeral cookies after file transfer completes
    background_tasks.add_task(remove_temp_directory, task_temp_dir)
    if cookies_token:
        background_tasks.add_task(delete_ephemeral_cookies, cookies_token)

    headers = {
        "Content-Disposition": build_content_disposition(sanitized_name),
        "Access-Control-Expose-Headers": "Content-Disposition"
    }

    return FileResponse(
        path=file_path,
        media_type=mime_type,
        headers=headers,
        background=background_tasks
    )


@router.get("/download-zip")
async def download_zip_archive(
    request: Request,
    background_tasks: BackgroundTasks,
    url: str = Query(..., description="Public video URL"),
    height: Optional[int] = Query(None, description="Target video height (e.g. 1080, 720)"),
    cookies_token: Optional[str] = Query(None, description="Optional ephemeral cookies session token")
):
    # Enforce rate limit
    check_rate_limit(request)

    # Enforce URL validity & SSRF check
    safe_url = validate_url(url)

    # Acquire concurrency semaphore
    try:
        await asyncio.wait_for(zip_semaphore.acquire(), timeout=15.0)
    except asyncio.TimeoutError:
        raise HTTPException(
            status_code=429,
            detail="Server is currently busy processing other ZIP archives. Please try again in a moment."
        )

    # Resolve ephemeral cookie file if token provided
    cookie_path = resolve_ephemeral_cookies(cookies_token) if cookies_token else None

    # Create isolated UUID directory for this ZIP task
    task_id = str(uuid.uuid4())
    task_temp_dir = os.path.join(settings.TEMP_DIR, task_id)
    os.makedirs(task_temp_dir, exist_ok=True)

    def release_and_cleanup():
        try:
            zip_semaphore.release()
        except ValueError:
            pass
        remove_temp_directory(task_temp_dir)
        if cookies_token:
            delete_ephemeral_cookies(cookies_token)

    try:
        zip_path, zip_filename = await download_zip(
            url=safe_url,
            height=height,
            output_dir=task_temp_dir,
            cookiefile=cookie_path
        )
    except Exception:
        release_and_cleanup()
        raise

    # Schedule semaphore release and directory deletion after streaming completes
    background_tasks.add_task(release_and_cleanup)

    headers = {
        "Content-Disposition": build_content_disposition(zip_filename),
        "Access-Control-Expose-Headers": "Content-Disposition"
    }

    return FileResponse(
        path=zip_path,
        media_type="application/zip",
        headers=headers,
        background=background_tasks
    )
