import os
from typing import List, Optional
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    MAX_FILESIZE_MB: int = 500
    MAX_DURATION_MIN: int = 60
    RATE_LIMIT_PER_MIN: int = 60
    ALLOWED_ORIGINS: str = "http://localhost:3000,http://127.0.0.1:3000"
    PROXY_URL: Optional[str] = None
    COOKIES_FILE: Optional[str] = None
    TEMP_DIR: str = os.path.join(os.path.dirname(os.path.dirname(__file__)), "temp", "downloads")

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore"
    )

    @property
    def allowed_origins_list(self) -> List[str]:
        if not self.ALLOWED_ORIGINS:
            return ["*"]
        return [origin.strip() for origin in self.ALLOWED_ORIGINS.split(",") if origin.strip()]


settings = Settings()
