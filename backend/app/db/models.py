import json
from datetime import datetime
from typing import Optional, List, Dict, Any
from sqlalchemy import (
    Column,
    String,
    Integer,
    Boolean,
    Text,
    DateTime,
    ForeignKey,
    JSON,
    Index
)
from sqlalchemy.orm import relationship
from app.db.session import Base


class AdminUser(Base):
    __tablename__ = "admin_users"

    id = Column(Integer, primary_key=True, autoincrement=True)
    username = Column(String(64), unique=True, nullable=False, index=True)
    password_hash = Column(String(256), nullable=False)
    is_active = Column(Boolean, default=True, nullable=False)
    failed_login_attempts = Column(Integer, default=0, nullable=False)
    locked_until = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    last_login = Column(DateTime, nullable=True)


class Page(Base):
    __tablename__ = "pages"

    slug = Column(String(128), primary_key=True, index=True)  # e.g., "youtube-video-downloader" or "home"
    title = Column(String(256), nullable=False)
    meta_description = Column(String(512), nullable=False)
    h1 = Column(String(256), nullable=False)
    intro = Column(Text, nullable=False)
    howto_steps = Column(JSON, nullable=False, default=list)  # [{"title": str, "description": str, "icon": str}]
    features = Column(JSON, nullable=False, default=list)     # [{"title": str, "description": str, "icon": str}]
    is_enabled = Column(Boolean, default=True, nullable=False)
    noindex = Column(Boolean, default=False, nullable=False)
    canonical_url = Column(String(256), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)

    faqs = relationship("FAQ", back_populates="page", cascade="all, delete-orphan")


class FAQ(Base):
    __tablename__ = "faqs"

    id = Column(Integer, primary_key=True, autoincrement=True)
    page_slug = Column(String(128), ForeignKey("pages.slug", ondelete="CASCADE"), nullable=True, index=True)
    question = Column(String(512), nullable=False)
    answer = Column(Text, nullable=False)
    sort_order = Column(Integer, default=0, nullable=False)
    is_global = Column(Boolean, default=False, nullable=False)
    is_enabled = Column(Boolean, default=True, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)

    page = relationship("Page", back_populates="faqs")


class SEOSettings(Base):
    __tablename__ = "seo_settings"

    id = Column(Integer, primary_key=True, default=1)
    site_name = Column(String(128), default="SaveReel.pro", nullable=False)
    title_template = Column(String(128), default="%s | SaveReel.pro", nullable=False)
    default_og_image = Column(String(256), default="/brand/og-image.png", nullable=False)
    canonical_domain = Column(String(256), default="https://savereel.pro", nullable=False)
    robots_txt = Column(Text, nullable=False, default="User-agent: *\nAllow: /\nDisallow: /admin/\nDisallow: /api/admin/\n\nSitemap: https://savereel.pro/sitemap.xml")
    sitemap_last_generated = Column(DateTime, nullable=True)


class TrackingSettings(Base):
    __tablename__ = "tracking_settings"

    id = Column(Integer, primary_key=True, default=1)
    ga4_id = Column(String(64), nullable=True)
    gtm_id = Column(String(64), nullable=True)
    meta_pixel_id = Column(String(64), nullable=True)
    clarity_id = Column(String(64), nullable=True)
    custom_head_script = Column(Text, nullable=True)
    custom_body_script = Column(Text, nullable=True)
    cookie_consent_enabled = Column(Boolean, default=True, nullable=False)
    do_not_track_enabled = Column(Boolean, default=True, nullable=False)


class AdSlot(Base):
    __tablename__ = "ad_slots"

    id = Column(String(64), primary_key=True)  # "header", "below_input", "above_formats", "footer", "sidebar"
    name = Column(String(128), nullable=False)
    is_enabled = Column(Boolean, default=False, nullable=False)
    code_snippet = Column(Text, default="", nullable=False)
    device_targeting = Column(String(32), default="all", nullable=False)  # "all", "desktop", "mobile"
    page_targeting = Column(String(256), default="all", nullable=False)   # "all" or comma-separated slugs
    min_height_px = Column(Integer, default=90, nullable=False)


class OverlaySettings(Base):
    __tablename__ = "overlay_settings"

    id = Column(String(64), primary_key=True)  # "newsletter_modal", "exit_intent", "sticky_bar", "interstitial"
    name = Column(String(128), nullable=False)
    overlay_type = Column(String(32), default="modal", nullable=False)  # "modal", "interstitial", "sticky_bar", "exit_intent"
    is_enabled = Column(Boolean, default=False, nullable=False)
    content_html = Column(Text, default="", nullable=False)
    trigger_type = Column(String(32), default="delay", nullable=False)  # "immediate", "delay", "on_download", "exit_intent"
    delay_sec = Column(Integer, default=3, nullable=False)
    frequency_cap_hours = Column(Integer, default=24, nullable=False)
    device_targeting = Column(String(32), default="all", nullable=False)  # "all", "desktop", "mobile"
    page_targeting = Column(String(256), default="all", nullable=False)
    close_delay_sec = Column(Integer, default=0, nullable=False)  # max 5s close button delay


class AuditLog(Base):
    __tablename__ = "audit_log"

    id = Column(Integer, primary_key=True, autoincrement=True)
    timestamp = Column(DateTime, default=datetime.utcnow, nullable=False, index=True)
    ip = Column(String(64), nullable=False)
    user = Column(String(64), nullable=False)
    action = Column(String(128), nullable=False)
    details = Column(Text, default="", nullable=False)


class AnalyticsEvent(Base):
    __tablename__ = "analytics_events"

    id = Column(Integer, primary_key=True, autoincrement=True)
    timestamp = Column(DateTime, default=datetime.utcnow, nullable=False, index=True)
    event_type = Column(String(64), nullable=False, index=True)  # "page_view", "download_click", "download_success", "download_error"
    platform = Column(String(64), nullable=True, index=True)     # "youtube", "tiktok", "instagram", etc.
    error_code = Column(String(64), nullable=True)
    page_slug = Column(String(128), nullable=True)
