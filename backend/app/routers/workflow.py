"""Human-approval gate for consequential actions (dispatching a roadmap to an n8n workflow)."""
from __future__ import annotations

from datetime import datetime, timezone

import httpx
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..config import Settings, get_settings
from ..db import get_session
from ..models import Analysis, ApprovalRequest, AuditEvent
from ..schemas import ApprovalDecision, DispatchRequest
from ..security import require_api_key

router = APIRouter(prefix="/api", tags=["workflow"], dependencies=[Depends(require_api_key)])


def _serialize(r: ApprovalRequest) -> dict:
    return {
        "id": r.id, "analysis_id": r.analysis_id, "action": r.action, "status": r.status,
        "requested_by": r.requested_by, "recipient": r.recipient, "decided_by": r.decided_by, "note": r.note, "outcome": r.outcome,
        "created_at": r.created_at.isoformat(), "decided_at": r.decided_at.isoformat() if r.decided_at else None,
    }


@router.post("/analyses/{analysis_id}/actions", status_code=202)
def request_action(analysis_id: str, body: DispatchRequest, session: Session = Depends(get_session)):
    if not session.get(Analysis, analysis_id):
        raise HTTPException(404, "Analysis not found")
    if body.action == "send_email_report" and not body.recipient:
        raise HTTPException(422, "recipient is required for send_email_report")
    req = ApprovalRequest(analysis_id=analysis_id, action=body.action, requested_by=body.requested_by, recipient=body.recipient)
    session.add(req)
    session.flush()
    session.add(AuditEvent(event="approval.requested", subject_id=req.id, detail={"action": body.action}))
    session.commit()
    return _serialize(req)


@router.get("/approvals")
def list_approvals(session: Session = Depends(get_session), status: str | None = None):
    q = select(ApprovalRequest).order_by(ApprovalRequest.created_at.desc()).limit(100)
    if status:
        q = q.where(ApprovalRequest.status == status)
    return [_serialize(r) for r in session.scalars(q).all()]


@router.get("/approvals/{approval_id}")
def get_approval(approval_id: str, session: Session = Depends(get_session)):
    """Used by the n8n email workflow to verify a human approved the request before sending."""
    req = session.get(ApprovalRequest, approval_id)
    if not req:
        raise HTTPException(404, "Approval request not found")
    return _serialize(req)


def _payload(analysis: Analysis) -> dict:
    res = analysis.result
    return {
        "source": "ai-business-transformation-auditor",
        "analysis_id": analysis.id,
        "company_name": res["company_name"],
        "is_demo": res.get("is_demo", False),
        "kpis": res["dashboard"]["kpis"],
        "roadmap": [{"phase": p["title"], "items": [i["name"] for i in p["items"]]} for p in res["roadmap"]["phases"]],
    }


@router.post("/approvals/{approval_id}/decision")
def decide(approval_id: str, body: ApprovalDecision, session: Session = Depends(get_session), settings: Settings = Depends(get_settings)):
    req = session.get(ApprovalRequest, approval_id)
    if not req:
        raise HTTPException(404, "Approval request not found")
    if req.status != "pending":
        raise HTTPException(409, f"Request already {req.status}")
    if body.decided_by.strip().lower() == req.requested_by.strip().lower():
        raise HTTPException(403, "Segregation of duties: the requester cannot approve their own request")
    req.decided_by = body.decided_by
    req.note = body.note
    req.decided_at = datetime.now(timezone.utc)
    if body.decision == "reject":
        req.status = "rejected"
    else:
        req.status = "approved"
        analysis = session.get(Analysis, req.analysis_id)
        if req.action == "send_email_report":
            req.outcome = {"dispatched": False, "reason": "Approval recorded. The app never sends email itself; the n8n "
                           "email workflow verifies this approval via GET /api/approvals/{id} before sending."}
        elif not settings.n8n_webhook_url:
            req.outcome = {"dispatched": False, "reason": "N8N_WEBHOOK_URL not configured; approval recorded only."}
        else:
            try:
                r = httpx.post(settings.n8n_webhook_url, json=_payload(analysis), timeout=10)
                r.raise_for_status()
                req.status = "dispatched"
                req.outcome = {"dispatched": True, "http_status": r.status_code}
            except httpx.HTTPError as exc:
                req.status = "failed"
                req.outcome = {"dispatched": False, "error": type(exc).__name__}
    session.add(AuditEvent(event="approval.decided", subject_id=req.id, detail={"decision": body.decision, "by": body.decided_by, "status": req.status}))
    session.commit()
    return _serialize(req)
