import asyncio
from typing import Any, Optional
from cachetools import TTLCache

# Cache storing video info metadata for 10 minutes (600 seconds)
_info_cache: TTLCache[str, Any] = TTLCache(maxsize=1000, ttl=600)
_lock = asyncio.Lock()


async def get_cached_info(url: str) -> Optional[Any]:
    async with _lock:
        return _info_cache.get(url)


async def set_cached_info(url: str, data: Any) -> None:
    async with _lock:
        _info_cache[url] = data
