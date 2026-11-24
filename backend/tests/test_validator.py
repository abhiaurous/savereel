import pytest
from fastapi import HTTPException
from app.services.validator import validate_url


def test_valid_urls():
    """Verify standard public URLs pass validation."""
    valid_urls = [
        "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
        "https://youtu.be/dQw4w9WgXcQ",
        "https://www.tiktok.com/@user/video/1234567890",
        "https://www.instagram.com/reel/Cx123456789/",
        "https://www.pinterest.com/pin/1234567890/",
        "https://twitter.com/NASA/status/1234567890123456789",
        "https://x.com/NASA/status/1234567890123456789",
        "https://www.facebook.com/watch/?v=123456789",
        "http://example.com/sample.mp4",
    ]
    for url in valid_urls:
        assert validate_url(url) == url


def test_unsupported_vimeo_and_reddit():
    """Verify Vimeo and Reddit URLs are cleanly rejected with a friendly message."""
    unsupported = [
        "https://vimeo.com/76979871",
        "https://player.vimeo.com/video/76979871",
        "https://www.reddit.com/r/videos/comments/xyz123/sample_video/",
        "https://redd.it/xyz123",
        "https://v.redd.it/abc123def",
        "https://reddit.app.link/abc123def",
    ]
    for url in unsupported:
        with pytest.raises(HTTPException) as exc_info:
            validate_url(url)
        assert exc_info.value.status_code == 400
        assert "Vimeo and Reddit are not supported" in exc_info.value.detail
        assert "Supported platforms are: YouTube, YouTube Shorts, Instagram Reels, TikTok, Pinterest, Facebook, and X (Twitter)" in exc_info.value.detail


def test_invalid_schemes():
    """Verify non-HTTP(S) schemes are blocked."""
    invalid_schemes = [
        "ftp://example.com/video.mp4",
        "file:///etc/passwd",
        "file:///C:/Windows/win.ini",
        "gopher://example.com",
        "data:text/plain;base64,SGVsbG8=",
        "javascript:alert(1)",
    ]
    for url in invalid_schemes:
        with pytest.raises(HTTPException) as exc_info:
            validate_url(url)
        assert exc_info.value.status_code == 400
        assert "scheme" in exc_info.value.detail.lower()


def test_excessive_length():
    """Verify URLs longer than 2048 characters are rejected."""
    long_url = "https://example.com/" + "a" * 2050
    with pytest.raises(HTTPException) as exc_info:
        validate_url(long_url)
    assert exc_info.value.status_code == 400
    assert "maximum length" in exc_info.value.detail.lower()


def test_empty_or_malformed_urls():
    """Verify empty or hostless URLs are rejected."""
    for bad in ["", "   ", "https://", "not-a-url"]:
        with pytest.raises(HTTPException) as exc_info:
            validate_url(bad)
        assert exc_info.value.status_code == 400


def test_ssrf_blocking_local_and_private_ips():
    """Verify SSRF protection blocks loopback, RFC 1918, link-local, and metadata services."""
    ssrf_targets = [
        "http://localhost:8000/api",
        "http://127.0.0.1:8080/secret",
        "http://127.0.1.1/",
        "http://0.0.0.0:3000",
        "http://10.0.0.1/admin",
        "http://10.254.254.254/",
        "http://172.16.0.1/",
        "http://172.31.255.255/",
        "http://192.168.1.1/router",
        "http://192.168.0.100/",
        "http://169.254.169.254/latest/meta-data/",  # AWS metadata
        "http://metadata.google.internal/computeMetadata/v1/",  # GCP metadata
        "http://service.local/",
        "http://app.internal/",
        "http://[::1]/status",
        "http://[fc00::1]/",
    ]
    for target in ssrf_targets:
        with pytest.raises(HTTPException) as exc_info:
            validate_url(target)
        assert exc_info.value.status_code == 400
        assert any(
            phrase in exc_info.value.detail.lower()
            for phrase in ["local", "private", "blocked", "resolve"]
        )
