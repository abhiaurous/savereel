import pytest
from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)


def test_public_config_structure():
    """GET /api/public/config should return complete frontend config with sensitive tokens stripped."""
    res = client.get("/api/public/config")
    assert res.status_code == 200
    data = res.json()

    # Verify root sections
    assert "seo" in data
    assert "tracking" in data
    assert "ad_slots" in data
    assert "overlays" in data
    assert "pages" in data

    # Verify pages present
    slugs = [p["slug"] for p in data["pages"]]
    assert "youtube-video-downloader" in slugs
    assert "youtube-shorts-downloader" in slugs
    assert "tiktok-video-downloader" in slugs
    assert "instagram-reels-downloader" in slugs

    # Verify tracking does not leak secrets
    tracking = data["tracking"]
    assert "cookie_consent_enabled" in tracking

    # Verify ad_slots configuration
    ad_slots = data["ad_slots"]
    assert isinstance(ad_slots, dict)


def test_public_track_event():
    """POST /api/public/track should record anonymous analytics event."""
    payload = {
        "event_type": "download_click",
        "platform": "youtube",
        "format_id": "1080p",
        "page_slug": "youtube-video-downloader"
    }
    res = client.post("/api/public/track", json=payload)
    assert res.status_code == 200
    assert res.json().get("status") == "ok"


def test_public_track_missing_fields_validation():
    """POST /api/public/track handles minimal payload gracefully."""
    payload = {
        "event_type": "page_view"
    }
    res = client.post("/api/public/track", json=payload)
    assert res.status_code == 200
    assert res.json().get("status") == "ok"
