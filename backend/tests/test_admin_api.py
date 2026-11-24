import pytest
from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)


@pytest.fixture
def auth_cookies():
    """Helper fixture to log in and return session cookies."""
    res = client.post("/api/admin/login", json={"username": "admin", "password": "AdminPass123!"})
    assert res.status_code == 200
    return res.cookies


def test_dashboard_endpoint(auth_cookies):
    """GET /api/admin/dashboard should return health, stats, and audit logs."""
    res = client.get("/api/admin/dashboard", cookies=auth_cookies)
    assert res.status_code == 200
    data = res.json()
    assert "system_health" in data
    assert "metrics_7d" in data
    assert "content_counts" in data
    assert "recent_audit_logs" in data
    assert data["system_health"]["ffmpeg"] is True
    assert data["content_counts"]["total_pages"] >= 9


def test_pages_crud(auth_cookies):
    """GET and PUT on /api/admin/pages."""
    # List all pages
    res = client.get("/api/admin/pages", cookies=auth_cookies)
    assert res.status_code == 200
    pages = res.json()
    assert len(pages) >= 9

    # Update YouTube page
    yt_page = next((p for p in pages if p["slug"] == "youtube-video-downloader"), None)
    assert yt_page is not None

    update_payload = {
        "slug": "youtube-video-downloader",
        "title": "YouTube Video Downloader - Fast 1080p MP4",
        "meta_description": "Download YouTube videos and Shorts in crisp 1080p MP4 or 192kbps MP3 audio.",
        "h1": "YouTube Video Downloader",
        "intro": "Updated intro text for testing.",
        "howto_steps": [],
        "features": [],
        "is_enabled": True,
        "noindex": False
    }
    update_res = client.put(f"/api/admin/pages/{yt_page['slug']}", json=update_payload, cookies=auth_cookies)
    assert update_res.status_code == 200
    assert update_res.json()["status"] == "ok"


def test_faqs_crud(auth_cookies):
    """Create, Read, Update, and Delete FAQs."""
    # Create new FAQ
    new_faq_payload = {
        "page_slug": "youtube-video-downloader",
        "question": "Test automated FAQ question?",
        "answer": "This is an automated FAQ answer for testing.",
        "sort_order": 99,
        "is_global": False,
        "is_enabled": True
    }
    create_res = client.post("/api/admin/faqs", json=new_faq_payload, cookies=auth_cookies)
    assert create_res.status_code == 200
    created_faq = create_res.json()
    assert created_faq["status"] == "ok"
    faq_id = created_faq["id"]

    # Read FAQs
    list_res = client.get("/api/admin/faqs?page_slug=youtube-video-downloader", cookies=auth_cookies)
    assert list_res.status_code == 200
    faqs = list_res.json()
    assert any(f["id"] == faq_id for f in faqs)

    # Update FAQ
    update_res = client.put(f"/api/admin/faqs/{faq_id}", json={
        "page_slug": "youtube-video-downloader",
        "question": "Updated test FAQ question?",
        "answer": "Updated test answer.",
        "sort_order": 100,
        "is_global": False,
        "is_enabled": True
    }, cookies=auth_cookies)
    assert update_res.status_code == 200
    assert update_res.json()["status"] == "ok"

    # Delete FAQ
    del_res = client.delete(f"/api/admin/faqs/{faq_id}", cookies=auth_cookies)
    assert del_res.status_code == 200
    assert del_res.json()["status"] == "ok"


def test_seo_and_indexing_settings(auth_cookies):
    """Test SEO settings retrieval, update, and IndexNow key generation."""
    # GET SEO settings
    get_res = client.get("/api/admin/seo", cookies=auth_cookies)
    assert get_res.status_code == 200
    data = get_res.json()
    assert "canonical_domain" in data

    # PUT SEO settings
    put_res = client.put("/api/admin/seo", json={
        "site_name": "SaveReel.pro",
        "title_template": "{title} | SaveReel.pro",
        "default_og_image": "/brand/og-image.png",
        "canonical_domain": "https://savereel.pro",
        "robots_txt": "User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /api/admin"
    }, cookies=auth_cookies)
    assert put_res.status_code == 200
    assert put_res.json()["status"] == "ok"

    # IndexNow key generation
    key_res = client.post("/api/admin/indexing/generate-key", cookies=auth_cookies)
    assert key_res.status_code == 200
    assert "indexnow_key" in key_res.json()
    assert len(key_res.json()["indexnow_key"]) == 32


def test_ads_and_overlays(auth_cookies):
    """Test Ads management and Overlays configuration."""
    # GET ads
    ads_res = client.get("/api/admin/ads", cookies=auth_cookies)
    assert ads_res.status_code == 200
    ads_data = ads_res.json()
    assert "master_switch" in ads_data
    assert "slots" in ads_data
    assert len(ads_data["slots"]) >= 5

    # Toggle master ads
    toggle_res = client.put("/api/admin/ads/master-toggle", json={"all_enabled": False}, cookies=auth_cookies)
    assert toggle_res.status_code == 200
    assert toggle_res.json()["status"] == "ok"

    # Restore master ads
    toggle_restore = client.put("/api/admin/ads/master-toggle", json={"all_enabled": True}, cookies=auth_cookies)
    assert toggle_restore.status_code == 200

    # GET overlays
    overlays_res = client.get("/api/admin/overlays", cookies=auth_cookies)
    assert overlays_res.status_code == 200
    overlays = overlays_res.json()
    assert len(overlays) >= 3


def test_export_configuration(auth_cookies):
    """Test full JSON configuration export."""
    res = client.get("/api/admin/settings/export", cookies=auth_cookies)
    assert res.status_code == 200
    export_data = res.json()
    assert "exported_at" in export_data
    assert "pages" in export_data
    assert "faqs" in export_data
    assert "seo" in export_data
    assert "tracking" in export_data
    assert "ad_slots" in export_data
    assert "overlays" in export_data
