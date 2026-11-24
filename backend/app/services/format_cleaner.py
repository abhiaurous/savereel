from typing import Any, Dict, List, Optional


def format_bytes(size: Optional[int | float]) -> str:
    """Format byte size into human readable string."""
    if size is None or size <= 0:
        return "Unknown size"
    for unit in ["B", "KB", "MB", "GB", "TB"]:
        if size < 1024.0:
            return f"{size:.1f} {unit}"
        size /= 1024.0
    return f"{size:.1f} PB"


def clean_and_dedupe_formats(info: Dict[str, Any]) -> List[Dict[str, Any]]:
    """
    Extracts, deduplicates, and labels video and audio formats.
    Returns clean quality entries strictly grouped by HEIGHT for the Video tab,
    hiding raw video-only and audio-only streams.
    Provides 'MP3 192kbps' and 'M4A original' for the Audio tab.
    """
    raw_formats = info.get("formats") or []
    cleaned: List[Dict[str, Any]] = []

    # Map target standard heights to human-friendly labels
    height_labels = {
        2160: "MP4 2160p (4K)",
        1440: "MP4 1440p (2K)",
        1080: "MP4 1080p",
        720: "MP4 720p",
        480: "MP4 480p",
        360: "MP4 360p",
        240: "MP4 240p",
        144: "MP4 144p",
    }

    # Group best video stream metadata by height
    best_by_height: Dict[int, Dict[str, Any]] = {}

    # Audio size estimator (best audio stream size if available)
    best_audio_size: Optional[int] = None
    for f in raw_formats:
        vcodec = f.get("vcodec") or "none"
        acodec = f.get("acodec") or "none"
        if vcodec == "none" and acodec != "none":
            size = f.get("filesize") or f.get("filesize_approx")
            if size and (best_audio_size is None or size > best_audio_size):
                best_audio_size = int(size)

    for f in raw_formats:
        vcodec = f.get("vcodec") or "none"
        if vcodec == "none":
            continue  # ignore audio-only stream in video group

        height = f.get("height")
        if not height or not isinstance(height, (int, float)):
            continue

        height = int(height)
        tbr = f.get("tbr") or 0
        ext = (f.get("ext") or "").lower()
        acodec = f.get("acodec") or "none"
        has_audio = acodec != "none"

        current_best = best_by_height.get(height)
        if current_best is None:
            best_by_height[height] = f
        else:
            # Prefer MP4 container, then higher bitrate/tbr
            curr_ext = (current_best.get("ext") or "").lower()
            curr_tbr = current_best.get("tbr") or 0

            score_f = (10 if ext == "mp4" else 0) + (tbr or 0)
            score_curr = (10 if curr_ext == "mp4" else 0) + (curr_tbr or 0)

            if score_f > score_curr:
                best_by_height[height] = f

    # Sort heights descending
    sorted_heights = sorted(best_by_height.keys(), reverse=True)

    for h in sorted_heights:
        f = best_by_height[h]
        fmt_id = str(f.get("format_id"))
        acodec = f.get("acodec") or "none"
        has_audio = acodec != "none"

        label = height_labels.get(h, f"MP4 {h}p")
        raw_size = f.get("filesize") or f.get("filesize_approx")
        total_size = raw_size
        if total_size and not has_audio and best_audio_size:
            total_size += best_audio_size

        cleaned.append({
            "format_id": f"bestvideo[height<={h}]+bestaudio/best[height<={h}]",
            "raw_format_id": fmt_id,
            "height": h,
            "label": label,
            "resolution": f"{h}p",
            "ext": "mp4",
            "type": "video",
            "filesize": total_size,
            "filesize_formatted": format_bytes(total_size),
            "fps": f.get("fps"),
        })

    # If no video heights were found, provide fallback best
    if not cleaned:
        cleaned.append({
            "format_id": "bestvideo+bestaudio/best",
            "raw_format_id": "best",
            "height": None,
            "label": "MP4 Best Quality",
            "resolution": "Auto",
            "ext": "mp4",
            "type": "video",
            "filesize": info.get("filesize") or info.get("filesize_approx"),
            "filesize_formatted": format_bytes(info.get("filesize") or info.get("filesize_approx")),
            "fps": None,
        })

    # Audio Tab Option 1: MP3 192kbps
    cleaned.append({
        "format_id": "bestaudio/best",
        "raw_format_id": "bestaudio",
        "audio_format": "mp3",
        "height": None,
        "label": "MP3 192kbps",
        "resolution": "192 kbps",
        "ext": "mp3",
        "type": "audio",
        "filesize": best_audio_size,
        "filesize_formatted": format_bytes(best_audio_size),
        "fps": None,
    })

    # Audio Tab Option 2: M4A original
    cleaned.append({
        "format_id": "bestaudio[ext=m4a]/bestaudio/best",
        "raw_format_id": "bestaudio",
        "audio_format": "m4a",
        "height": None,
        "label": "M4A original",
        "resolution": "Original",
        "ext": "m4a",
        "type": "audio",
        "filesize": best_audio_size,
        "filesize_formatted": format_bytes(best_audio_size),
        "fps": None,
    })

    return cleaned
