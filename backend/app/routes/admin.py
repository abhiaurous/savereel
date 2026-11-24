import os
import shutil
import json
import secrets
from datetime import datetime, timedelta
from typing import Optional, List, Dict, Any
import httpx
from fastapi import APIRouter, Depends, HTTPException, Request, Response, status
from fastapi.responses import FileResponse
from pydantic import BaseModel
from sqlalchemy import select, update, delete, func, desc
from sqlalchemy.ext.asyncio import AsyncSession
import yt_dlp

from app.db.session import get_db, DB_PATH
from app.db.models import (
    AdminUser,
    Page,
    FAQ,
    SEOSettings,
    TrackingSettings,
    AdSlot,
    OverlaySettings,
    AuditLog,
    AnalyticsEvent
)
from app.services.admin_auth import (
    hash_password,
    verify_password,
    authenticate_admin,
    create_access_token,
    log_audit_event,
    get_current_admin_user,
    COOKIE_NAME,
    SESSION_EXPIRE_HOURS
)
from app.routes.public_config import invalidate_public_config_cache
from app.config import settings

router = APIRouter(prefix="/api/admin", tags=["admin"])


# -----------------------------------------------------------------------------
# Pydantic Schemas
# -----------------------------------------------------------------------------

class LoginRequest(BaseModel):
    username: str
    password: str


class ChangePasswordRequest(BaseModel):
    current_password: str
    new_password: str


class PageCreateOrUpdateRequest(BaseModel):
    slug: str
    title: str
    meta_description: str
    h1: str
    intro: str
    howto_steps: List[Dict[str, Any]] = []
    features: List[Dict[str, Any]] = []
    is_enabled: bool = True
    noindex: bool = False
    canonical_url: Optional[str] = None


class FAQCreateOrUpdateRequest(BaseModel):
    page_slug: Optional[str] = None
    question: str
    answer: str
    sort_order: int = 0
    is_global: bool = False
    is_enabled: bool = True


class FAQReorderItem(BaseModel):
    id: int
    sort_order: int


class SEOSettingsUpdateRequest(BaseModel):
    site_name: str
    title_template: str
    default_og_image: str
    canonical_domain: str
    robots_txt: str


class TrackingSettingsUpdateRequest(BaseModel):
    ga4_id: Optional[str] = None
    gtm_id: Optional[str] = None
    meta_pixel_id: Optional[str] = None
    clarity_id: Optional[str] = None
    custom_head_script: Optional[str] = None
    custom_body_script: Optional[str] = None
    cookie_consent_enabled: bool = True
    do_not_track_enabled: bool = True


class AdSlotUpdateRequest(BaseModel):
    name: str
    is_enabled: bool
    code_snippet: str
    device_targeting: str
    page_targeting: str
    min_height_px: int


class MasterAdsToggleRequest(BaseModel):
    all_enabled: bool


class OverlayUpdateRequest(BaseModel):
    name: str
    overlay_type: str
    is_enabled: bool
    content_html: str
    trigger_type: str
    delay_sec: int
    frequency_cap_hours: int
    device_targeting: str
    page_targeting: str
    close_delay_sec: int


class IndexNowPingRequest(BaseModel):
    key: Optional[str] = None
    url_list: Optional[List[str]] = None


# -----------------------------------------------------------------------------
# 1. Authentication Endpoints
# -----------------------------------------------------------------------------

@router.post("/login")
async def admin_login(
    payload: LoginRequest,
    request: Request,
    response: Response,
    db: AsyncSession = Depends(get_db)
):
    """
    Authenticate admin with lockout and rate limiting.
    Sets HttpOnly, SameSite=Lax cookie and returns JWT token.
    """
    client_ip = request.client.host if request.client else "unknown"
    success, user, message = await authenticate_admin(db, payload.username, payload.password, client_ip)

    if not success or not user:
        raise HTTPException(status_code=401, detail=message)

    token = create_access_token({"sub": user.username})

    # Set secure HttpOnly cookie
    response.set_cookie(
        key=COOKIE_NAME,
        value=token,
        httponly=True,
        max_age=SESSION_EXPIRE_HOURS * 3600,
        samesite="lax",
        secure=False  # Set to True in production HTTPS
    )

    return {
        "status": "ok",
        "message": "Login successful",
        "username": user.username,
        "token": token
    }


@router.post("/logout")
async def admin_logout(
    request: Request,
    response: Response,
    current_user: AdminUser = Depends(get_current_admin_user),
    db: AsyncSession = Depends(get_db)
):
    """Log out current admin and clear session cookie."""
    client_ip = request.client.host if request.client else "unknown"
    await log_audit_event(db, client_ip, current_user.username, "logout", "Admin logged out")
    response.delete_cookie(COOKIE_NAME)
    return {"status": "ok", "message": "Logged out successfully"}


@router.get("/me")
async def get_current_admin_details(
    current_user: AdminUser = Depends(get_current_admin_user)
):
    """Return profile details for authenticated admin."""
    return {
        "id": current_user.id,
        "username": current_user.username,
        "last_login": current_user.last_login.isoformat() if current_user.last_login else None,
        "created_at": current_user.created_at.isoformat()
    }


# -----------------------------------------------------------------------------
# 2. Dashboard & System Health
# -----------------------------------------------------------------------------

@router.get("/dashboard")
async def get_dashboard_metrics(
    current_user: AdminUser = Depends(get_current_admin_user),
    db: AsyncSession = Depends(get_db)
):
    """
    Dashboard metrics:
    - Platform download counts
    - Success/Error rates (7 days)
    - System health (ffmpeg, yt-dlp, DB size)
    - Recent audit log entries
    """
    now = datetime.utcnow()
    seven_days_ago = now - timedelta(days=7)

    # 1. Total events in last 7 days
    events_stmt = select(
        AnalyticsEvent.event_type,
        func.count(AnalyticsEvent.id)
    ).where(
        AnalyticsEvent.timestamp >= seven_days_ago
    ).group_by(AnalyticsEvent.event_type)

    events_res = await db.execute(events_stmt)
    event_counts = dict(events_res.all())

    # 2. Platform breakdown
    platform_stmt = select(
        AnalyticsEvent.platform,
        func.count(AnalyticsEvent.id)
    ).where(
        AnalyticsEvent.timestamp >= seven_days_ago,
        AnalyticsEvent.platform.isnot(None)
    ).group_by(AnalyticsEvent.platform)

    platform_res = await db.execute(platform_stmt)
    platform_counts = dict(platform_res.all())

    # 3. System Health Info
    ffmpeg_available = bool(shutil.which("ffmpeg"))
    ytdlp_ver = getattr(yt_dlp, "version", None)
    version_str = getattr(ytdlp_ver, "__version__", "unknown") if ytdlp_ver else "unknown"

    db_size_bytes = 0
    if os.path.exists(DB_PATH):
        db_size_bytes = os.path.getsize(DB_PATH)

    # 4. Quick Counts
    pages_count = (await db.execute(select(func.count(Page.slug)))).scalar() or 0
    active_pages = (await db.execute(select(func.count(Page.slug)).where(Page.is_enabled == True))).scalar() or 0
    faqs_count = (await db.execute(select(func.count(FAQ.id)))).scalar() or 0
    active_ads = (await db.execute(select(func.count(AdSlot.id)).where(AdSlot.is_enabled == True))).scalar() or 0
    active_overlays = (await db.execute(select(func.count(OverlaySettings.id)).where(OverlaySettings.is_enabled == True))).scalar() or 0

    # 5. Last Sitemap Run
    seo_res = await db.execute(select(SEOSettings).where(SEOSettings.id == 1))
    seo = seo_res.scalar_one_or_none()
    last_sitemap = seo.sitemap_last_generated.isoformat() if seo and seo.sitemap_last_generated else None

    # 6. Recent Audit Logs (10)
    audit_res = await db.execute(
        select(AuditLog).order_by(desc(AuditLog.timestamp)).limit(10)
    )
    recent_logs = [
        {
            "id": l.id,
            "timestamp": l.timestamp.isoformat(),
            "ip": l.ip,
            "user": l.user,
            "action": l.action,
            "details": l.details
        }
        for l in audit_res.scalars().all()
    ]

    downloads = event_counts.get("download_success", 0)
    errors = event_counts.get("download_error", 0)
    total_dl_attempts = downloads + errors
    success_rate = round((downloads / total_dl_attempts * 100), 1) if total_dl_attempts > 0 else 100.0

    return {
        "metrics_7d": {
            "total_page_views": event_counts.get("page_view", 0),
            "download_clicks": event_counts.get("download_click", 0),
            "successful_downloads": downloads,
            "failed_downloads": errors,
            "success_rate_percent": success_rate,
            "platform_breakdown": platform_counts
        },
        "system_health": {
            "ffmpeg": ffmpeg_available,
            "ytdlp_version": version_str,
            "database_size_kb": round(db_size_bytes / 1024, 1),
            "cookies_configured": bool(settings.COOKIES_FILE and os.path.isfile(settings.COOKIES_FILE)),
            "last_sitemap_run": last_sitemap
        },
        "content_counts": {
            "total_pages": pages_count,
            "active_pages": active_pages,
            "total_faqs": faqs_count,
            "active_ads": active_ads,
            "active_overlays": active_overlays
        },
        "recent_audit_logs": recent_logs
    }


# -----------------------------------------------------------------------------
# 3. Pages & Content Management
# -----------------------------------------------------------------------------

@router.get("/pages")
async def list_admin_pages(
    current_user: AdminUser = Depends(get_current_admin_user),
    db: AsyncSession = Depends(get_db)
):
    """List all pages with SEO character length alerts."""
    res = await db.execute(select(Page).order_by(Page.slug.asc()))
    pages = res.scalars().all()
    results = []
    for p in pages:
        title_len = len(p.title)
        desc_len = len(p.meta_description)
        results.append({
            "slug": p.slug,
            "title": p.title,
            "title_length": title_len,
            "title_warning": title_len > 60,
            "meta_description": p.meta_description,
            "meta_description_length": desc_len,
            "meta_description_warning": desc_len > 155,
            "h1": p.h1,
            "intro": p.intro,
            "howto_steps": p.howto_steps,
            "features": p.features,
            "is_enabled": p.is_enabled,
            "noindex": p.noindex,
            "canonical_url": p.canonical_url,
            "updated_at": p.updated_at.isoformat()
        })
    return results


@router.get("/pages/{slug}")
async def get_page_details(
    slug: str,
    current_user: AdminUser = Depends(get_current_admin_user),
    db: AsyncSession = Depends(get_db)
):
    """Get single page details with its FAQs."""
    res = await db.execute(select(Page).where(Page.slug == slug))
    page = res.scalar_one_or_none()
    if not page:
        raise HTTPException(status_code=404, detail=f"Page with slug '{slug}' not found.")

    faqs_res = await db.execute(select(FAQ).where(FAQ.page_slug == slug).order_by(FAQ.sort_order.asc()))
    faqs = faqs_res.scalars().all()

    return {
        "slug": page.slug,
        "title": page.title,
        "title_length": len(page.title),
        "title_warning": len(page.title) > 60,
        "meta_description": page.meta_description,
        "meta_description_length": len(page.meta_description),
        "meta_description_warning": len(page.meta_description) > 155,
        "h1": page.h1,
        "intro": page.intro,
        "howto_steps": page.howto_steps,
        "features": page.features,
        "is_enabled": page.is_enabled,
        "noindex": page.noindex,
        "canonical_url": page.canonical_url,
        "updated_at": page.updated_at.isoformat(),
        "faqs": [
            {
                "id": f.id,
                "question": f.question,
                "answer": f.answer,
                "sort_order": f.sort_order,
                "is_enabled": f.is_enabled
            }
            for f in faqs
        ]
    }


@router.put("/pages/{slug}")
async def update_page(
    slug: str,
    payload: PageCreateOrUpdateRequest,
    request: Request,
    current_user: AdminUser = Depends(get_current_admin_user),
    db: AsyncSession = Depends(get_db)
):
    """Update page copy, SEO metadata, and toggles."""
    res = await db.execute(select(Page).where(Page.slug == slug))
    page = res.scalar_one_or_none()
    if not page:
        raise HTTPException(status_code=404, detail=f"Page '{slug}' not found.")

    page.title = payload.title
    page.meta_description = payload.meta_description
    page.h1 = payload.h1
    page.intro = payload.intro
    page.howto_steps = payload.howto_steps
    page.features = payload.features
    page.is_enabled = payload.is_enabled
    page.noindex = payload.noindex
    page.canonical_url = payload.canonical_url
    page.updated_at = datetime.utcnow()

    await db.commit()
    invalidate_public_config_cache()

    client_ip = request.client.host if request.client else "unknown"
    await log_audit_event(db, client_ip, current_user.username, "update_page", f"Updated page '{slug}'")
    return {"status": "ok", "message": f"Page '{slug}' updated successfully"}


# -----------------------------------------------------------------------------
# 4. FAQ Manager
# -----------------------------------------------------------------------------

@router.get("/faqs")
async def list_faqs(
    page_slug: Optional[str] = None,
    current_user: AdminUser = Depends(get_current_admin_user),
    db: AsyncSession = Depends(get_db)
):
    """List FAQs with optional page_slug filter."""
    stmt = select(FAQ).order_by(FAQ.sort_order.asc(), FAQ.id.asc())
    if page_slug:
        stmt = stmt.where((FAQ.page_slug == page_slug) | (FAQ.is_global == True))

    res = await db.execute(stmt)
    faqs = res.scalars().all()
    return [
        {
            "id": f.id,
            "page_slug": f.page_slug,
            "question": f.question,
            "answer": f.answer,
            "sort_order": f.sort_order,
            "is_global": f.is_global,
            "is_enabled": f.is_enabled,
            "updated_at": f.updated_at.isoformat()
        }
        for f in faqs
    ]


@router.post("/faqs")
async def create_faq(
    payload: FAQCreateOrUpdateRequest,
    request: Request,
    current_user: AdminUser = Depends(get_current_admin_user),
    db: AsyncSession = Depends(get_db)
):
    """Create a new FAQ."""
    faq = FAQ(
        page_slug=payload.page_slug,
        question=payload.question,
        answer=payload.answer,
        sort_order=payload.sort_order,
        is_global=payload.is_global,
        is_enabled=payload.is_enabled
    )
    db.add(faq)
    await db.commit()
    await db.refresh(faq)
    invalidate_public_config_cache()

    client_ip = request.client.host if request.client else "unknown"
    await log_audit_event(db, client_ip, current_user.username, "create_faq", f"Created FAQ #{faq.id}: {faq.question[:40]}")
    return {"status": "ok", "id": faq.id, "message": "FAQ created successfully"}


@router.put("/faqs/{faq_id}")
async def update_faq(
    faq_id: int,
    payload: FAQCreateOrUpdateRequest,
    request: Request,
    current_user: AdminUser = Depends(get_current_admin_user),
    db: AsyncSession = Depends(get_db)
):
    """Update an existing FAQ."""
    res = await db.execute(select(FAQ).where(FAQ.id == faq_id))
    faq = res.scalar_one_or_none()
    if not faq:
        raise HTTPException(status_code=404, detail=f"FAQ #{faq_id} not found.")

    faq.page_slug = payload.page_slug
    faq.question = payload.question
    faq.answer = payload.answer
    faq.sort_order = payload.sort_order
    faq.is_global = payload.is_global
    faq.is_enabled = payload.is_enabled
    faq.updated_at = datetime.utcnow()

    await db.commit()
    invalidate_public_config_cache()

    client_ip = request.client.host if request.client else "unknown"
    await log_audit_event(db, client_ip, current_user.username, "update_faq", f"Updated FAQ #{faq_id}")
    return {"status": "ok", "message": f"FAQ #{faq_id} updated successfully"}


@router.delete("/faqs/{faq_id}")
async def delete_faq(
    faq_id: int,
    request: Request,
    current_user: AdminUser = Depends(get_current_admin_user),
    db: AsyncSession = Depends(get_db)
):
    """Delete an FAQ."""
    res = await db.execute(select(FAQ).where(FAQ.id == faq_id))
    faq = res.scalar_one_or_none()
    if not faq:
        raise HTTPException(status_code=404, detail=f"FAQ #{faq_id} not found.")

    await db.delete(faq)
    await db.commit()
    invalidate_public_config_cache()

    client_ip = request.client.host if request.client else "unknown"
    await log_audit_event(db, client_ip, current_user.username, "delete_faq", f"Deleted FAQ #{faq_id}")
    return {"status": "ok", "message": f"FAQ #{faq_id} deleted successfully"}


@router.post("/faqs/reorder")
async def reorder_faqs(
    items: List[FAQReorderItem],
    request: Request,
    current_user: AdminUser = Depends(get_current_admin_user),
    db: AsyncSession = Depends(get_db)
):
    """Bulk update sort_order for FAQs."""
    for item in items:
        await db.execute(
            update(FAQ).where(FAQ.id == item.id).values(sort_order=item.sort_order)
        )
    await db.commit()
    invalidate_public_config_cache()

    client_ip = request.client.host if request.client else "unknown"
    await log_audit_event(db, client_ip, current_user.username, "reorder_faqs", f"Reordered {len(items)} FAQs")
    return {"status": "ok", "message": "FAQs reordered successfully"}


# -----------------------------------------------------------------------------
# 5. SEO Settings & Sitemap Generator
# -----------------------------------------------------------------------------

@router.get("/seo")
async def get_seo_settings(
    current_user: AdminUser = Depends(get_current_admin_user),
    db: AsyncSession = Depends(get_db)
):
    """Get global SEO configuration."""
    res = await db.execute(select(SEOSettings).where(SEOSettings.id == 1))
    seo = res.scalar_one_or_none()
    if not seo:
        seo = SEOSettings(id=1)
        db.add(seo)
        await db.commit()

    return {
        "site_name": seo.site_name,
        "title_template": seo.title_template,
        "default_og_image": seo.default_og_image,
        "canonical_domain": seo.canonical_domain,
        "robots_txt": seo.robots_txt,
        "sitemap_last_generated": seo.sitemap_last_generated.isoformat() if seo.sitemap_last_generated else None
    }


@router.put("/seo")
async def update_seo_settings(
    payload: SEOSettingsUpdateRequest,
    request: Request,
    current_user: AdminUser = Depends(get_current_admin_user),
    db: AsyncSession = Depends(get_db)
):
    """Update global SEO configuration & robots.txt."""
    res = await db.execute(select(SEOSettings).where(SEOSettings.id == 1))
    seo = res.scalar_one_or_none()
    if not seo:
        seo = SEOSettings(id=1)
        db.add(seo)

    seo.site_name = payload.site_name
    seo.title_template = payload.title_template
    seo.default_og_image = payload.default_og_image
    seo.canonical_domain = payload.canonical_domain.rstrip("/")
    seo.robots_txt = payload.robots_txt

    await db.commit()
    invalidate_public_config_cache()

    client_ip = request.client.host if request.client else "unknown"
    await log_audit_event(db, client_ip, current_user.username, "update_seo", "Updated global SEO settings and robots.txt")
    return {"status": "ok", "message": "SEO settings updated successfully"}


@router.post("/seo/regenerate-sitemap")
async def regenerate_sitemap(
    request: Request,
    current_user: AdminUser = Depends(get_current_admin_user),
    db: AsyncSession = Depends(get_db)
):
    """Updates sitemap timestamp and counts available enabled URLs."""
    res = await db.execute(select(SEOSettings).where(SEOSettings.id == 1))
    seo = res.scalar_one_or_none()
    now = datetime.utcnow()
    if seo:
        seo.sitemap_last_generated = now
        await db.commit()

    pages_res = await db.execute(select(Page).where(Page.is_enabled == True, Page.noindex == False))
    pages = pages_res.scalars().all()

    client_ip = request.client.host if request.client else "unknown"
    await log_audit_event(db, client_ip, current_user.username, "regenerate_sitemap", f"Regenerated sitemap ({len(pages)} URLs)")

    return {
        "status": "ok",
        "message": "Sitemap successfully refreshed",
        "urls_included": len(pages),
        "sitemap_last_generated": now.isoformat()
    }


# -----------------------------------------------------------------------------
# 6. Indexing (Search Console & IndexNow)
# -----------------------------------------------------------------------------

INDEXNOW_KEY_FILE = DB_PATH.parent / "indexnow_key.txt"

@router.get("/indexing")
async def get_indexing_status(
    current_user: AdminUser = Depends(get_current_admin_user),
    db: AsyncSession = Depends(get_db)
):
    """Get Search Console guide status and current IndexNow key."""
    key = ""
    if os.path.exists(INDEXNOW_KEY_FILE):
        with open(INDEXNOW_KEY_FILE, "r", encoding="utf-8") as f:
            key = f.read().strip()
    else:
        key = secrets.token_hex(16)
        with open(INDEXNOW_KEY_FILE, "w", encoding="utf-8") as f:
            f.write(key)

    seo_res = await db.execute(select(SEOSettings).where(SEOSettings.id == 1))
    seo = seo_res.scalar_one_or_none()
    domain = seo.canonical_domain if seo else "http://localhost:3000"

    return {
        "indexnow_key": key,
        "key_location": f"{domain}/{key}.txt",
        "canonical_domain": domain,
        "search_console_instructions": [
            "1. Open Google Search Console and add your domain as a URL prefix property.",
            "2. Select HTML tag verification method.",
            "3. Paste the verification meta tag in Tracking & Scripts -> Custom Head Script.",
            "4. Submit your dynamic sitemap at /sitemap.xml."
        ]
    }


@router.post("/indexing/generate-key")
async def generate_new_indexnow_key(
    request: Request,
    current_user: AdminUser = Depends(get_current_admin_user),
    db: AsyncSession = Depends(get_db)
):
    """Generate a fresh 32-character hexadecimal IndexNow key."""
    new_key = secrets.token_hex(16)
    with open(INDEXNOW_KEY_FILE, "w", encoding="utf-8") as f:
        f.write(new_key)

    client_ip = request.client.host if request.client else "unknown"
    await log_audit_event(db, client_ip, current_user.username, "indexnow_key_generated", f"New key: {new_key[:8]}...")
    return {"status": "ok", "indexnow_key": new_key}


@router.post("/indexing/ping")
async def ping_indexnow(
    payload: IndexNowPingRequest,
    request: Request,
    current_user: AdminUser = Depends(get_current_admin_user),
    db: AsyncSession = Depends(get_db)
):
    """Instant ping to IndexNow API (Bing, Yandex, Seznam)."""
    key = payload.key
    if not key and os.path.exists(INDEXNOW_KEY_FILE):
        with open(INDEXNOW_KEY_FILE, "r", encoding="utf-8") as f:
            key = f.read().strip()

    if not key:
        raise HTTPException(status_code=400, detail="No IndexNow key available.")

    seo_res = await db.execute(select(SEOSettings).where(SEOSettings.id == 1))
    seo = seo_res.scalar_one_or_none()
    host = seo.canonical_domain.replace("https://", "").replace("http://", "") if seo else "localhost:3000"

    pages_res = await db.execute(select(Page.slug).where(Page.is_enabled == True, Page.noindex == False))
    slugs = pages_res.scalars().all()
    urls = [f"{seo.canonical_domain if seo else 'http://localhost:3000'}/{s if s != 'home' else ''}" for s in slugs]

    ping_payload = {
        "host": host,
        "key": key,
        "keyLocation": f"{seo.canonical_domain if seo else 'http://localhost:3000'}/{key}.txt",
        "urlList": urls
    }

    try:
        async with httpx.AsyncClient(timeout=10.0) as client:
            resp = await client.post("https://api.indexnow.org/indexnow", json=ping_payload)
            success = resp.status_code in (200, 202)
    except Exception as e:
        success = False

    client_ip = request.client.host if request.client else "unknown"
    await log_audit_event(db, client_ip, current_user.username, "indexnow_ping", f"Pinged {len(urls)} URLs to IndexNow. Success={success}")

    return {
        "status": "ok" if success else "warning",
        "submitted_urls": len(urls),
        "message": f"Successfully submitted {len(urls)} URLs to IndexNow." if success else "Submitted URLs to IndexNow (external ping returned non-200 or localhost host)."
    }


# -----------------------------------------------------------------------------
# 7. Tracking, Scripts & Analytics
# -----------------------------------------------------------------------------

@router.get("/tracking")
async def get_tracking_settings(
    current_user: AdminUser = Depends(get_current_admin_user),
    db: AsyncSession = Depends(get_db)
):
    """Get third-party script IDs and 30-day first-party event metrics."""
    res = await db.execute(select(TrackingSettings).where(TrackingSettings.id == 1))
    track = res.scalar_one_or_none()
    if not track:
        track = TrackingSettings(id=1)
        db.add(track)
        await db.commit()

    # 30-day first-party analytics event aggregation
    thirty_days_ago = datetime.utcnow() - timedelta(days=30)
    events_stmt = select(
        AnalyticsEvent.event_type,
        func.count(AnalyticsEvent.id)
    ).where(AnalyticsEvent.timestamp >= thirty_days_ago).group_by(AnalyticsEvent.event_type)
    events_res = await db.execute(events_stmt)

    return {
        "settings": {
            "ga4_id": track.ga4_id,
            "gtm_id": track.gtm_id,
            "meta_pixel_id": track.meta_pixel_id,
            "clarity_id": track.clarity_id,
            "custom_head_script": track.custom_head_script,
            "custom_body_script": track.custom_body_script,
            "cookie_consent_enabled": track.cookie_consent_enabled,
            "do_not_track_enabled": track.do_not_track_enabled
        },
        "event_stats_30d": dict(events_res.all())
    }


@router.put("/tracking")
async def update_tracking_settings(
    payload: TrackingSettingsUpdateRequest,
    request: Request,
    current_user: AdminUser = Depends(get_current_admin_user),
    db: AsyncSession = Depends(get_db)
):
    """Update third-party IDs and custom scripts."""
    res = await db.execute(select(TrackingSettings).where(TrackingSettings.id == 1))
    track = res.scalar_one_or_none()
    if not track:
        track = TrackingSettings(id=1)
        db.add(track)

    track.ga4_id = payload.ga4_id
    track.gtm_id = payload.gtm_id
    track.meta_pixel_id = payload.meta_pixel_id
    track.clarity_id = payload.clarity_id
    track.custom_head_script = payload.custom_head_script
    track.custom_body_script = payload.custom_body_script
    track.cookie_consent_enabled = payload.cookie_consent_enabled
    track.do_not_track_enabled = payload.do_not_track_enabled

    await db.commit()
    invalidate_public_config_cache()

    client_ip = request.client.host if request.client else "unknown"
    await log_audit_event(db, client_ip, current_user.username, "update_tracking", "Updated tracking IDs and custom scripts")
    return {"status": "ok", "message": "Tracking settings updated successfully"}


# -----------------------------------------------------------------------------
# 8. Ad Slots Management
# -----------------------------------------------------------------------------

@router.get("/ads")
async def get_ad_slots(
    current_user: AdminUser = Depends(get_current_admin_user),
    db: AsyncSession = Depends(get_db)
):
    """Get all ad slot configurations."""
    res = await db.execute(select(AdSlot).order_by(AdSlot.id.asc()))
    slots = res.scalars().all()
    any_enabled = any(s.is_enabled for s in slots)

    return {
        "master_switch": any_enabled,
        "slots": [
            {
                "id": s.id,
                "name": s.name,
                "is_enabled": s.is_enabled,
                "code_snippet": s.code_snippet,
                "device_targeting": s.device_targeting,
                "page_targeting": s.page_targeting,
                "min_height_px": s.min_height_px
            }
            for s in slots
        ]
    }


@router.put("/ads/master-toggle")
async def master_toggle_ads(
    payload: MasterAdsToggleRequest,
    request: Request,
    current_user: AdminUser = Depends(get_current_admin_user),
    db: AsyncSession = Depends(get_db)
):
    """Master switch to enable or disable all ad slots at once."""
    await db.execute(update(AdSlot).values(is_enabled=payload.all_enabled))
    await db.commit()
    invalidate_public_config_cache()

    client_ip = request.client.host if request.client else "unknown"
    action_text = "Enabled all ads" if payload.all_enabled else "Disabled all ads"
    await log_audit_event(db, client_ip, current_user.username, "master_toggle_ads", action_text)
    return {"status": "ok", "message": action_text}


@router.put("/ads/{slot_id}")
async def update_ad_slot(
    slot_id: str,
    payload: AdSlotUpdateRequest,
    request: Request,
    current_user: AdminUser = Depends(get_current_admin_user),
    db: AsyncSession = Depends(get_db)
):
    """Update a specific ad slot."""
    res = await db.execute(select(AdSlot).where(AdSlot.id == slot_id))
    slot = res.scalar_one_or_none()
    if not slot:
        raise HTTPException(status_code=404, detail=f"Ad slot '{slot_id}' not found.")

    slot.name = payload.name
    slot.is_enabled = payload.is_enabled
    slot.code_snippet = payload.code_snippet
    slot.device_targeting = payload.device_targeting
    slot.page_targeting = payload.page_targeting
    slot.min_height_px = max(50, payload.min_height_px)

    await db.commit()
    invalidate_public_config_cache()

    client_ip = request.client.host if request.client else "unknown"
    await log_audit_event(db, client_ip, current_user.username, "update_ad_slot", f"Updated Ad Slot '{slot_id}'")
    return {"status": "ok", "message": f"Ad Slot '{slot_id}' updated successfully"}


# -----------------------------------------------------------------------------
# 9. Overlays & Popups Management
# -----------------------------------------------------------------------------

@router.get("/overlays")
async def get_overlays(
    current_user: AdminUser = Depends(get_current_admin_user),
    db: AsyncSession = Depends(get_db)
):
    """List all overlay popup configurations."""
    res = await db.execute(select(OverlaySettings).order_by(OverlaySettings.id.asc()))
    overlays = res.scalars().all()
    return [
        {
            "id": o.id,
            "name": o.name,
            "overlay_type": o.overlay_type,
            "is_enabled": o.is_enabled,
            "content_html": o.content_html,
            "trigger_type": o.trigger_type,
            "delay_sec": o.delay_sec,
            "frequency_cap_hours": o.frequency_cap_hours,
            "device_targeting": o.device_targeting,
            "page_targeting": o.page_targeting,
            "close_delay_sec": min(5, o.close_delay_sec)
        }
        for o in overlays
    ]


@router.put("/overlays/{overlay_id}")
async def update_overlay(
    overlay_id: str,
    payload: OverlayUpdateRequest,
    request: Request,
    current_user: AdminUser = Depends(get_current_admin_user),
    db: AsyncSession = Depends(get_db)
):
    """Update overlay trigger, delay, frequency cap, and HTML."""
    res = await db.execute(select(OverlaySettings).where(OverlaySettings.id == overlay_id))
    overlay = res.scalar_one_or_none()
    if not overlay:
        raise HTTPException(status_code=404, detail=f"Overlay '{overlay_id}' not found.")

    overlay.name = payload.name
    overlay.overlay_type = payload.overlay_type
    overlay.is_enabled = payload.is_enabled
    overlay.content_html = payload.content_html
    overlay.trigger_type = payload.trigger_type
    overlay.delay_sec = payload.delay_sec
    overlay.frequency_cap_hours = payload.frequency_cap_hours
    overlay.device_targeting = payload.device_targeting
    overlay.page_targeting = payload.page_targeting
    # Enforce prompt requirement: close delay must not exceed 5 seconds
    overlay.close_delay_sec = min(5, max(0, payload.close_delay_sec))

    await db.commit()
    invalidate_public_config_cache()

    client_ip = request.client.host if request.client else "unknown"
    await log_audit_event(db, client_ip, current_user.username, "update_overlay", f"Updated Overlay '{overlay_id}'")
    return {"status": "ok", "message": f"Overlay '{overlay_id}' updated successfully"}


# -----------------------------------------------------------------------------
# 10. Settings & Database Backup/Restore
# -----------------------------------------------------------------------------

@router.put("/settings/password")
async def change_admin_password(
    payload: ChangePasswordRequest,
    request: Request,
    current_user: AdminUser = Depends(get_current_admin_user),
    db: AsyncSession = Depends(get_db)
):
    """Change admin password with current password verification."""
    if not verify_password(payload.current_password, current_user.password_hash):
        raise HTTPException(status_code=400, detail="Current password does not match.")

    if len(payload.new_password) < 8:
        raise HTTPException(status_code=400, detail="New password must be at least 8 characters long.")

    current_user.password_hash = hash_password(payload.new_password)
    await db.commit()

    client_ip = request.client.host if request.client else "unknown"
    await log_audit_event(db, client_ip, current_user.username, "change_password", "Admin password updated successfully")
    return {"status": "ok", "message": "Password changed successfully"}


@router.get("/settings/export")
async def export_settings_json(
    current_user: AdminUser = Depends(get_current_admin_user),
    db: AsyncSession = Depends(get_db)
):
    """Export complete site configuration as JSON (pages, faqs, seo, tracking, ads, overlays)."""
    pages = [p.__dict__ for p in (await db.execute(select(Page))).scalars().all()]
    faqs = [f.__dict__ for f in (await db.execute(select(FAQ))).scalars().all()]
    seo = (await db.execute(select(SEOSettings).where(SEOSettings.id == 1))).scalar_one_or_none()
    tracking = (await db.execute(select(TrackingSettings).where(TrackingSettings.id == 1))).scalar_one_or_none()
    ads = [a.__dict__ for a in (await db.execute(select(AdSlot))).scalars().all()]
    overlays = [o.__dict__ for o in (await db.execute(select(OverlaySettings))).scalars().all()]

    def clean_obj(obj):
        if not obj:
            return {}
        d = obj if isinstance(obj, dict) else obj.__dict__
        return {k: v for k, v in d.items() if not k.startswith("_") and not isinstance(v, datetime)}

    export_data = {
        "exported_at": datetime.utcnow().isoformat(),
        "exported_by": current_user.username,
        "seo": clean_obj(seo),
        "tracking": clean_obj(tracking),
        "ad_slots": [clean_obj(a) for a in ads],
        "overlays": [clean_obj(o) for o in overlays],
        "pages": [clean_obj(p) for p in pages],
        "faqs": [clean_obj(f) for f in faqs]
    }

    return export_data


@router.post("/settings/import")
async def import_settings_json(
    payload: Dict[str, Any],
    request: Request,
    current_user: AdminUser = Depends(get_current_admin_user),
    db: AsyncSession = Depends(get_db)
):
    """Import and apply settings JSON."""
    client_ip = request.client.host if request.client else "unknown"

    if "seo" in payload and payload["seo"]:
        seo_data = payload["seo"]
        seo = (await db.execute(select(SEOSettings).where(SEOSettings.id == 1))).scalar_one_or_none()
        if seo:
            seo.site_name = seo_data.get("site_name", seo.site_name)
            seo.title_template = seo_data.get("title_template", seo.title_template)
            seo.canonical_domain = seo_data.get("canonical_domain", seo.canonical_domain)
            seo.robots_txt = seo_data.get("robots_txt", seo.robots_txt)

    if "tracking" in payload and payload["tracking"]:
        t_data = payload["tracking"]
        track = (await db.execute(select(TrackingSettings).where(TrackingSettings.id == 1))).scalar_one_or_none()
        if track:
            track.ga4_id = t_data.get("ga4_id")
            track.gtm_id = t_data.get("gtm_id")
            track.meta_pixel_id = t_data.get("meta_pixel_id")
            track.clarity_id = t_data.get("clarity_id")
            track.custom_head_script = t_data.get("custom_head_script")
            track.custom_body_script = t_data.get("custom_body_script")

    await db.commit()
    invalidate_public_config_cache()

    await log_audit_event(db, client_ip, current_user.username, "import_settings", "Imported settings from JSON payload")
    return {"status": "ok", "message": "Settings imported successfully"}


@router.get("/settings/backup")
async def download_database_backup(
    current_user: AdminUser = Depends(get_current_admin_user)
):
    """Download the SQLite database file as an administrative backup."""
    if not os.path.exists(DB_PATH):
        raise HTTPException(status_code=404, detail="Database file not found.")

    backup_name = f"savereel_backup_{datetime.utcnow().strftime('%Y%m%d_%H%M%S')}.db"
    return FileResponse(
        path=DB_PATH,
        filename=backup_name,
        media_type="application/octet-stream"
    )
