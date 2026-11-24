import pytest
from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)

SUPPORTED_PLATFORM_URLS = [
    ("YouTube", "https://www.youtube.com/watch?v=dQw4w9WgXcQ"),
    ("YouTube Short", "https://www.youtube.com/shorts/3lOqF68rU3M"),
    ("TikTok", "https://www.tiktok.com/@tiktok/video/7106594312292453678"),
    ("Instagram Reel", "https://www.instagram.com/reel/Cx123456789/"),
    ("Pinterest", "https://www.pinterest.com/pin/1234567890/"),
    ("Facebook", "https://www.facebook.com/watch/?v=123456789"),
    ("X (Twitter)", "https://x.com/NASA/status/1234567890123456789"),
]

UNSUPPORTED_URLS = [
    ("Vimeo standard", "https://vimeo.com/76979871"),
    ("Vimeo player", "https://player.vimeo.com/video/76979871"),
    ("Reddit comments", "https://www.reddit.com/r/videos/comments/xyz123/sample_video/"),
    ("Reddit shortlink", "https://redd.it/xyz123"),
    ("Reddit video cdn", "https://v.redd.it/abc123def"),
    ("Reddit app link", "https://reddit.app.link/abc123def"),
]

EXPECTED_ERROR_PHRASE = "Vimeo and Reddit are not supported"
EXPECTED_SUPPORTED_LIST = "Supported platforms are: YouTube, YouTube Shorts, Instagram Reels, TikTok, Pinterest, Facebook, and X (Twitter)"


def test_unsupported_platforms_rejected_on_info():
    """Verify POST /api/info returns 400 with friendly message for Vimeo & Reddit."""
    for label, url in UNSUPPORTED_URLS:
        res = client.post("/api/info", json={"url": url})
        assert res.status_code == 400, f"Expected 400 for {label} ({url}), got {res.status_code}"
        data = res.json()
        detail = data.get("detail", "")
        assert EXPECTED_ERROR_PHRASE in detail, f"Expected '{EXPECTED_ERROR_PHRASE}' in detail for {label}"
        assert EXPECTED_SUPPORTED_LIST in detail, f"Expected '{EXPECTED_SUPPORTED_LIST}' in detail for {label}"


def test_unsupported_platforms_rejected_on_download():
    """Verify GET /api/download returns 400 with friendly message for Vimeo & Reddit."""
    for label, url in UNSUPPORTED_URLS:
        res = client.get("/api/download", params={"url": url})
        assert res.status_code == 400, f"Expected 400 for {label} ({url}), got {res.status_code}"
        data = res.json()
        detail = data.get("detail", "")
        assert EXPECTED_ERROR_PHRASE in detail
        assert EXPECTED_SUPPORTED_LIST in detail


def test_supported_platform_validation_passes():
    """Verify supported platforms pass initial URL validation (do not fail with 400 unsupported)."""
    for label, url in SUPPORTED_PLATFORM_URLS:
        from app.services.validator import validate_url
        normalized = validate_url(url)
        assert normalized is not None
        assert not any(d in normalized for d in ("reddit.com", "vimeo.com"))
