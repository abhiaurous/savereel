import pytest
from app.services.validator import normalize_url, strip_tracking_params
from app.utils.errors import friendly_error


def test_strip_tracking_parameters():
    url = (
        "https://www.youtube.com/watch?v=dQw4w9WgXcQ"
        "&utm_source=newsletter&utm_medium=email&utm_campaign=promo&si=abcdef123&fbclid=XYZ"
    )
    cleaned = strip_tracking_params(url)
    assert cleaned == "https://www.youtube.com/watch?v=dQw4w9WgXcQ"


def test_strip_tracking_preserves_clean_urls():
    url = "https://www.tiktok.com/@user/video/1234567890"
    assert strip_tracking_params(url) == url


def test_strip_tracking_instagram():
    url = (
        "https://www.instagram.com/reel/Cx123456789/"
        "?utm_source=share&utm_medium=social&igsh=abc123456"
    )
    cleaned = strip_tracking_params(url)
    assert "utm_source" not in cleaned
    assert "utm_medium" not in cleaned
    assert "igsh" not in cleaned
    assert cleaned.startswith("https://www.instagram.com/reel/Cx123456789/")


def test_friendly_error_ffmpeg_missing():
    status, msg = friendly_error(Exception("ERROR: ffmpeg is not installed or not found in system PATH"))
    assert status == 500
    assert "ffmpeg" in msg.lower()


def test_friendly_error_login_required():
    insta_err = Exception("ERROR: [instagram] The web client only works when logged-in. Use --cookies")
    status, msg = friendly_error(insta_err)
    assert status in (401, 403)
    assert "login" in msg.lower() or "authentication" in msg.lower()

    yt_err = Exception("ERROR: [youtube] 12345: Account authentication is required. Use --cookies-from-browser")
    status, msg = friendly_error(yt_err)
    assert status in (401, 403)
    assert "authentication" in msg.lower() or "login" in msg.lower()


def test_friendly_error_403_and_429():
    err_403 = Exception("HTTP Error 403: Blocked")
    status, msg = friendly_error(err_403)
    assert status == 403
    assert "bot protection" in msg.lower() or "blocked" in msg.lower()

    err_429 = Exception("HTTP Error 429: Too Many Requests")
    status, msg = friendly_error(err_429)
    assert status == 429
    assert "rate-limited" in msg.lower() or "bot protection" in msg.lower()


def test_friendly_error_private_and_embed_restricted():
    priv_err = Exception("ERROR: [youtube] This video is private")
    status, msg = friendly_error(priv_err)
    assert status == 403
    assert "private" in msg.lower()

    embed_err = Exception("ERROR: Embedding is disabled by the request of the video owner.")
    status, msg = friendly_error(embed_err)
    assert status == 403
    assert "embedding" in msg.lower() or "restricted" in msg.lower()


def test_friendly_error_fallback_surfaces_last_line():
    unknown_err = Exception("Traceback (most recent call last):\nFile 'foo.py'\nERROR: Unable to parse playlist manifest format 492")
    status, msg = friendly_error(unknown_err)
    assert status == 400
    assert "unable to parse playlist manifest format 492" in msg.lower()
