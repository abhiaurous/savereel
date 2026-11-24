import asyncio
import os
import shutil
import time
import logging
from app.config import settings

logger = logging.getLogger("savereel.cleaner")


def remove_temp_directory(dir_path: str) -> None:
    """Safely remove a temporary directory and all its contents."""
    if os.path.exists(dir_path):
        try:
            shutil.rmtree(dir_path, ignore_errors=True)
            logger.info(f"Cleaned up temporary directory: {dir_path}")
        except Exception as e:
            logger.warning(f"Failed to delete {dir_path}: {e}")


def cleanup_expired_temp_files(max_age_seconds: int = 600) -> None:
    """
    Scans the temporary downloads directory and deletes folders/files
    older than max_age_seconds (default 10 minutes).
    """
    temp_root = settings.TEMP_DIR
    if not os.path.exists(temp_root):
        return

    now = time.time()
    try:
        for entry in os.scandir(temp_root):
            try:
                stat = entry.stat()
                age = now - stat.st_mtime
                if age > max_age_seconds:
                    if entry.is_dir():
                        shutil.rmtree(entry.path, ignore_errors=True)
                    else:
                        os.remove(entry.path)
                    logger.info(f"Removed expired temp item: {entry.name} (age: {int(age)}s)")
            except Exception as e:
                logger.warning(f"Error checking {entry.name}: {e}")
    except Exception as e:
        logger.warning(f"Error scanning temp directory {temp_root}: {e}")


async def periodic_temp_cleanup_task(interval_seconds: int = 120) -> None:
    """Background loop that periodically cleans expired temp files."""
    while True:
        try:
            cleanup_expired_temp_files(max_age_seconds=600)
        except Exception as e:
            logger.error(f"Error in background cleanup: {e}")
        await asyncio.sleep(interval_seconds)
