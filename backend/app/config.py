"""Application configuration loaded from environment variables.

Secrets (database password, AI API key, admin API key) are only ever read
from the environment / a local `.env` file that is git-ignored.
"""
from functools import lru_cache
from typing import Literal

from pydantic import Field, SecretStr
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    app_name: str = "AI Business Transformation Auditor"
    # "demo": no authentication, deterministic engine, sample scenarios available.
    # "production": write/admin endpoints require the X-API-Key header.
    app_mode: Literal["demo", "production"] = "demo"

    database_url: str = "postgresql+psycopg://auditor:auditor_local_dev@localhost:5432/auditor"

    # OpenAI-compatible provider. Leave AI_API_KEY empty to run the deterministic engine only.
    ai_provider: str = "deterministic"  # "deterministic" | "openai-compatible"
    ai_base_url: str = "https://api.openai.com/v1"
    ai_model: str = "gpt-4o-mini"
    ai_api_key: SecretStr | None = None
    ai_timeout_seconds: float = 30.0

    # Authentication for non-demo deployments.
    admin_api_key: SecretStr | None = None

    # n8n integration (optional). Dispatch only happens after human approval.
    n8n_webhook_url: str | None = None

    cors_origins: str = "http://localhost:5173,http://127.0.0.1:5173,http://localhost:8080"
    rate_limit_per_minute: int = Field(default=120, ge=1)
    max_request_bytes: int = Field(default=512_000, ge=1024)

    @property
    def cors_origin_list(self) -> list[str]:
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]

    @property
    def ai_enabled(self) -> bool:
        return (
            self.ai_provider == "openai-compatible"
            and self.ai_api_key is not None
            and bool(self.ai_api_key.get_secret_value().strip())
        )


@lru_cache
def get_settings() -> Settings:
    return Settings()
