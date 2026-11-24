import time
from collections import defaultdict
from fastapi import HTTPException, Request
from app.config import settings

# In-memory timestamp records per client IP
_ip_requests: dict[str, list[float]] = defaultdict(list)


def check_rate_limit(request: Request) -> None:
    """
    Sliding window per-IP rate limiter.
    Raises HTTP 429 if the request count exceeds RATE_LIMIT_PER_MIN in the last 60 seconds.
    """
    client_ip = request.client.host if request.client else "unknown"
    now = time.time()
    window_start = now - 60.0

    # Filter out requests older than 1 minute
    timestamps = [t for t in _ip_requests[client_ip] if t > window_start]
    
    if len(timestamps) >= settings.RATE_LIMIT_PER_MIN:
        raise HTTPException(
            status_code=429,
            detail=f"Rate limit exceeded. You may only make {settings.RATE_LIMIT_PER_MIN} requests per minute."
        )

    timestamps.append(now)
    _ip_requests[client_ip] = timestamps
