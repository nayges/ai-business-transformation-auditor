from urllib.parse import urlparse

from fastapi import APIRouter, Depends
from sqlalchemy import text
from sqlalchemy.orm import Session

from ..config import Settings, get_settings
from ..db import get_session
from ..schemas import Compliance, Department, ProcessCategory, RevenueRange
from ..services.catalog import DEPARTMENT_LABELS
from ..services.engine import ENGINE_NAME

router = APIRouter(prefix="/api", tags=["system"])


@router.get("/health")
def health(session: Session = Depends(get_session)):
    session.execute(text("SELECT 1"))
    return {"status": "ok", "database": "ok"}


@router.get("/meta")
def meta(settings: Settings = Depends(get_settings)):
    return {
        "app_name": settings.app_name,
        "mode": settings.app_mode,
        "ai_enabled": settings.ai_enabled,
        "ai_model": settings.ai_model if settings.ai_enabled else None,
        "engine": ENGINE_NAME,
        "n8n_configured": bool(settings.n8n_webhook_url),
        "config": _config_status(settings),
        "departments": [{"value": d.value, "label": DEPARTMENT_LABELS[d.value]} for d in Department],
        "process_categories": [c.value for c in ProcessCategory],
        "revenue_ranges": [r.value for r in RevenueRange],
        "compliance_options": [c.value for c in Compliance],
    }


def _present(secret) -> bool:
    return secret is not None and bool(secret.get_secret_value().strip())


def _config_status(settings: Settings) -> dict:
    """Configuration status for the Settings page. Reports only whether secrets are present, never their values."""
    host = urlparse(settings.ai_base_url).hostname or ""
    return {
        "ai_provider": settings.ai_provider,
        "ai_base_url_host": host,
        "ai_model_configured": settings.ai_model,
        "ai_api_key_present": _present(settings.ai_api_key),
        "admin_api_key_present": _present(settings.admin_api_key),
        "auth_required": settings.app_mode == "production",
        "simulated_ai_available": settings.app_mode == "demo",
        "n8n_webhook_host": (urlparse(settings.n8n_webhook_url).hostname or "") if settings.n8n_webhook_url else None,
        "rate_limit_per_minute": settings.rate_limit_per_minute,
        "max_request_bytes": settings.max_request_bytes,
    }
