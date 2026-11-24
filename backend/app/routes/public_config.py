import time
from typing import Optional, Dict, Any, List
from fastapi import APIRouter, Depends, HTTPException, Request, Response
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from app.db.session import get_db
from app.db.models import (
    Page,
    FAQ,
    SEOSettings,
    TrackingSettings,
    AdSlot,
    OverlaySettings,
    AnalyticsEvent
)

router = APIRouter(prefix="/api/public", tags=["public"])

# In-memory cache for public configuration (60 seconds TTL)
_CONFIG_CACHE: Optional[Dict[str, Any]] = None
_CACHE_TIMESTAMP: float = 0
CACHE_TTL_SECONDS = 60


def invalidate_public_config_cache():
    """Invalidate the cache whenever an admin updates pages, ads, or settings."""
    global _CONFIG_CACHE, _CACHE_TIMESTAMP
    _CONFIG_CACHE = None
    _CACHE_TIMESTAMP = 0


class TrackingEventRequest(BaseModel):
    event_type: str  # "page_view", "download_click", "download_success", "download_error"
    platform: Optional[str] = None
    error_code: Optional[str] = None
    page_slug: Optional[str] = None


@router.get("/config")
async def get_public_config(db: AsyncSession = Depends(get_db)):
    """
    Returns public configuration for the frontend:
    - Active SEO pages metadata
    - FAQs (global & page-specific)
    - Active ad slots
    - Active overlays
    - Public analytics IDs (zero secrets)
    - Cookie consent settings
    Cached in-memory with a 60-second TTL for maximum throughput.
    """
    global _CONFIG_CACHE, _CACHE_TIMESTAMP

    now = time.time()
    if _CONFIG_CACHE is not None and (now - _CACHE_TIMESTAMP) < CACHE_TTL_SECONDS:
        return _CONFIG_CACHE

    # 1. Fetch enabled pages
    pages_res = await db.execute(select(Page).where(Page.is_enabled == True))
    pages = pages_res.scalars().all()
    pages_data = [
        {
            "slug": p.slug,
            "title": p.title,
            "meta_description": p.meta_description,
            "h1": p.h1,
            "intro": p.intro,
            "howto_steps": p.howto_steps,
            "features": p.features,
            "noindex": p.noindex,
            "canonical_url": p.canonical_url,
        }
        for p in pages
    ]

    # 2. Fetch enabled FAQs
    faqs_res = await db.execute(
        select(FAQ).where(FAQ.is_enabled == True).order_by(FAQ.sort_order.asc())
    )
    faqs = faqs_res.scalars().all()
    faqs_data = [
        {
            "id": f.id,
            "page_slug": f.page_slug,
            "question": f.question,
            "answer": f.answer,
            "sort_order": f.sort_order,
            "is_global": f.is_global,
        }
        for f in faqs
    ]

    # 3. Fetch SEO Settings
    seo_res = await db.execute(select(SEOSettings).where(SEOSettings.id == 1))
    seo = seo_res.scalar_one_or_none()
    seo_data = {
        "site_name": seo.site_name if seo else "SaveReel.pro",
        "title_template": seo.title_template if seo else "%s | SaveReel.pro",
        "default_og_image": seo.default_og_image if seo else "/brand/og-image.png",
        "canonical_domain": seo.canonical_domain if seo else "https://savereel.pro",
    }

    # 4. Fetch Tracking Settings (Zero PII, public IDs only)
    track_res = await db.execute(select(TrackingSettings).where(TrackingSettings.id == 1))
    track = track_res.scalar_one_or_none()
    tracking_data = {
        "ga4_id": track.ga4_id if track else None,
        "gtm_id": track.gtm_id if track else None,
        "meta_pixel_id": track.meta_pixel_id if track else None,
        "clarity_id": track.clarity_id if track else None,
        "custom_head_script": track.custom_head_script if track else None,
        "custom_body_script": track.custom_body_script if track else None,
        "cookie_consent_enabled": track.cookie_consent_enabled if track else True,
        "do_not_track_enabled": track.do_not_track_enabled if track else True,
    }

    # 5. Fetch Active Ad Slots
    ads_res = await db.execute(select(AdSlot).where(AdSlot.is_enabled == True))
    ads = ads_res.scalars().all()
    ads_data = {
        slot.id: {
            "name": slot.name,
            "is_enabled": slot.is_enabled,
            "code_snippet": slot.code_snippet,
            "device_targeting": slot.device_targeting,
            "page_targeting": slot.page_targeting,
            "min_height_px": slot.min_height_px,
        }
        for slot in ads
    }

    # 6. Fetch Active Overlays
    overlays_res = await db.execute(select(OverlaySettings).where(OverlaySettings.is_enabled == True))
    overlays = overlays_res.scalars().all()
    overlays_data = [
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
            "close_delay_sec": min(5, o.close_delay_sec),
        }
        for o in overlays
    ]

    result = {
        "pages": pages_data,
        "faqs": faqs_data,
        "seo": seo_data,
        "tracking": tracking_data,
        "ad_slots": ads_data,
        "overlays": overlays_data,
        "cached_at": now,
    }

    _CONFIG_CACHE = result
    _CACHE_TIMESTAMP = now
    return result


@router.post("/track")
async def track_event(payload: TrackingEventRequest, db: AsyncSession = Depends(get_db)):
    """
    Lightweight, privacy-first event tracking:
    Records anonymized interaction metrics (page_view, download_click, download_success, download_error).
    Stores ZERO personally identifiable information (no IP, no user agent, no cookies).
    """
    event = AnalyticsEvent(
        event_type=payload.event_type[:64],
        platform=payload.platform[:64] if payload.platform else None,
        error_code=payload.error_code[:64] if payload.error_code else None,
        page_slug=payload.page_slug[:128] if payload.page_slug else None,
    )
    db.add(event)
    await db.commit()
    return {"status": "ok"}
