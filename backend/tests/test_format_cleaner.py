from app.services.format_cleaner import clean_and_dedupe_formats, format_bytes


def test_format_bytes_utility():
    assert format_bytes(None) == "Unknown size"
    assert format_bytes(0) == "Unknown size"
    assert format_bytes(500) == "500.0 B"
    assert format_bytes(1024) == "1.0 KB"
    assert format_bytes(1024 * 1024 * 15.5) == "15.5 MB"
    assert format_bytes(1024 * 1024 * 1024 * 1.2) == "1.2 GB"


def test_format_cleaner_deduplication_and_labeling():
    mock_info = {
        "formats": [
            # 1080p WebM (VP9, video-only)
            {
                "format_id": "248",
                "ext": "webm",
                "vcodec": "vp9",
                "acodec": "none",
                "height": 1080,
                "tbr": 2500,
                "filesize": 50000000,
            },
            # 1080p MP4 (H.264, video-only) - preferred container
            {
                "format_id": "137",
                "ext": "mp4",
                "vcodec": "avc1.640028",
                "acodec": "none",
                "height": 1080,
                "tbr": 2600,
                "filesize": 52000000,
            },
            # 720p MP4 (progressive with audio)
            {
                "format_id": "22",
                "ext": "mp4",
                "vcodec": "avc1.64001F",
                "acodec": "mp4a.40.2",
                "height": 720,
                "tbr": 1500,
                "filesize": 30000000,
            },
            # 480p MP4
            {
                "format_id": "135",
                "ext": "mp4",
                "vcodec": "avc1.4d401e",
                "acodec": "none",
                "height": 480,
                "tbr": 800,
                "filesize": 15000000,
            },
            # Best audio stream (128 kbps AAC)
            {
                "format_id": "140",
                "ext": "m4a",
                "vcodec": "none",
                "acodec": "mp4a.40.2",
                "filesize": 4000000,
            },
        ]
    }

    results = clean_and_dedupe_formats(mock_info)

    # Check that formats list is sorted descending by resolution, followed by audio
    labels = [f["label"] for f in results]
    assert "MP4 1080p" in labels
    assert "MP4 720p" in labels
    assert "MP4 480p" in labels
    assert "MP3 192kbps" in labels

    # Check 1080p deduped to the mp4 format 137, and needs bestaudio merged
    fmt_1080 = next(f for f in results if f["label"] == "MP4 1080p")
    assert fmt_1080["raw_format_id"] == "137"
    assert "bestvideo" in fmt_1080["format_id"] and "bestaudio" in fmt_1080["format_id"]
    assert fmt_1080["type"] == "video"

    # Check 720p format
    fmt_720 = next(f for f in results if f["label"] == "MP4 720p")
    assert fmt_720["raw_format_id"] == "22"
    assert "height<=720" in fmt_720["format_id"]

    # Check MP3 audio entry
    fmt_audio = next(f for f in results if f["label"] == "MP3 192kbps")
    assert fmt_audio["type"] == "audio"
    assert fmt_audio["ext"] == "mp3"
    assert fmt_audio["format_id"] == "bestaudio/best"


def test_format_cleaner_empty_formats_fallback():
    """Verify fallback behavior when video has no formats listed."""
    mock_info = {
        "title": "Direct Stream",
        "formats": [],
        "filesize": 12000000,
    }

    results = clean_and_dedupe_formats(mock_info)
    assert len(results) >= 2
    assert results[0]["label"] == "MP4 Best Quality"
    assert results[0]["type"] == "video"
    assert results[1]["label"] == "MP3 192kbps"
    assert results[1]["type"] == "audio"
