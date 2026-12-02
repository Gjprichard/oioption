"""
System Backend Configuration
"""

import os
from pydantic_settings import BaseSettings
from functools import lru_cache
from typing import Optional


class Settings(BaseSettings):
    """Application settings loaded from environment variables."""

    # Database
    DATABASE_URL: str = "sqlite:///data/optiondb.sqlite3"

    # JWT - must be set via JWT_SECRET_KEY environment variable
    JWT_SECRET_KEY: str
    JWT_ALGORITHM: str = "HS256"

    # Redis cache
    REDIS_URL: str = "redis://localhost:6379/1"
    CACHE_ENABLED: bool = True

    # CORS - additional origins from env (comma-separated)
    CORS_ORIGINS: list[str] = [
        "http://localhost:3001",
        "http://localhost:3000",
        "http://127.0.0.1:3001",
    ]
    CORS_EXTRA_ORIGINS: str = ""  # Comma-separated extra origins from env

    # Server
    HOST: str = "0.0.0.0"
    PORT: int = 8001

    # Dev mode
    DEV_MODE: bool = False

    # Immutable release metadata supplied by the deployment pipeline.
    APP_RELEASE_GIT_SHA: str = "unknown"
    APP_RELEASE_BUILD_DATE: str = "unknown"

    # Project root (for resolving relative DB paths)
    PROJECT_ROOT: str = os.path.dirname(
        os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    )

    @property
    def all_cors_origins(self) -> list[str]:
        """All CORS origins including extra from env."""
        origins = list(self.CORS_ORIGINS)
        if self.CORS_EXTRA_ORIGINS:
            for o in self.CORS_EXTRA_ORIGINS.split(","):
                o = o.strip()
                if o and o not in origins:
                    origins.append(o)
        return origins

    class Config:
        env_file = ".env"
        env_file_encoding = "utf-8"
        extra = "ignore"


@lru_cache()
def get_settings() -> Settings:
    return Settings()
