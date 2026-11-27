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
        "departments": [{"value": d.value, "label": DEPARTMENT_LABELS[d.value]} for d in Department],
        "process_categories": [c.value for c in ProcessCategory],
        "revenue_ranges": [r.value for r in RevenueRange],
        "compliance_options": [c.value for c in Compliance],
    }
