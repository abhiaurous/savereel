from typing import Optional
from fastapi import APIRouter, Request, HTTPException
from pydantic import BaseModel, Field

from app.services.validator import validate_url
from app.services.cache import get_cached_info, set_cached_info
from app.services.ytdlp_service import extract_video_info
from app.services.rate_limiter import check_rate_limit
from app.services.cookie_validator import (
    save_ephemeral_cookies,
    resolve_ephemeral_cookies,
)

router = APIRouter(prefix="/api", tags=["info"])


class InfoRequest(BaseModel):
    url: str = Field(..., max_length=2048, description="The public media URL to extract.")
    cookies_token: Optional[str] = Field(None, description="Optional ephemeral cookies session token")


@router.post("/info")
async def get_info(request: Request):
    # Enforce rate limit
    check_rate_limit(request)

    content_type = request.headers.get("content-type", "").lower()
    raw_url: str = ""
    cookies_token: Optional[str] = None
    cookie_path: Optional[str] = None

    if "multipart/form-data" in content_type:
        form = await request.form()
        raw_url = str(form.get("url") or "")
        uploaded_file = form.get("cookies_file")
        token_in_form = form.get("cookies_token")

        if uploaded_file and hasattr(uploaded_file, "read"):
            content = await uploaded_file.read()
            if content:
                cookie_path, cookies_token = save_ephemeral_cookies(content)
        elif token_in_form:
            cookies_token = str(token_in_form)
            cookie_path = resolve_ephemeral_cookies(cookies_token)
    else:
        try:
            body_dict = await request.json()
        except Exception:
            raise HTTPException(status_code=400, detail="Invalid JSON or form body.")

        raw_url = str(body_dict.get("url") or "")
        token_in_json = body_dict.get("cookies_token")
        if token_in_json:
            cookies_token = str(token_in_json)
            cookie_path = resolve_ephemeral_cookies(cookies_token)

    if not raw_url.strip():
        raise HTTPException(status_code=400, detail="Missing required field: url")

    # Validate URL and enforce SSRF defenses
    safe_url = validate_url(raw_url)

    # Check 10-minute cache (only when no authenticated cookies are attached)
    if not cookie_path:
        cached = await get_cached_info(safe_url)
        if cached:
            return cached

    # Extract metadata via threadpool yt-dlp engine with optional ephemeral cookie
    info = await extract_video_info(safe_url, cookiefile=cookie_path)

    # Attach cookies_token if authenticated session was established
    if cookies_token:
        info["cookies_token"] = cookies_token

    # Save anonymous requests to cache
    if not cookie_path:
        await set_cached_info(safe_url, info)

    return info
