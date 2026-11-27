from __future__ import annotations

from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import PlainTextResponse, Response
from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..config import Settings, get_settings
from ..db import get_session
from ..models import Analysis, Assessment, AuditEvent
from ..schemas import AssessmentInput
from ..security import require_api_key
from ..services import ai_provider, engine, exports, roi
from ..services.demo import SCENARIO_LABELS, load_scenarios
from ..services.report import to_markdown

router = APIRouter(prefix="/api", tags=["assessments"], dependencies=[Depends(require_api_key)])


def _check_simulate(simulate_ai: bool, settings: Settings) -> None:
    if simulate_ai and settings.app_mode != "demo":
        raise HTTPException(403, "Simulated AI suggestions are only available in demo mode")


def _run(session: Session, assessment: Assessment, settings: Settings, simulate_ai: bool = False) -> Analysis:
    data = assessment.payload
    result = engine.analyze(data)
    if simulate_ai:
        result = ai_provider.simulate(result)
    else:
        result = ai_provider.enrich(data, result, settings)
    result["is_demo"] = assessment.is_demo
    analysis = Analysis(assessment_id=assessment.id, engine=result["engine"], result=result)
    session.add(analysis)
    session.add(AuditEvent(event="analysis.created", subject_id=assessment.id, detail={"engine": result["engine"]}))
    session.commit()
    return analysis


def _create(session: Session, payload: AssessmentInput, settings: Settings, demo_key: str | None = None,
            simulate_ai: bool = False) -> dict:
    data = payload.model_dump(mode="json")
    a = Assessment(company_name=data["company_name"], industry=data["industry"], payload=data,
                   is_demo=demo_key is not None, demo_scenario=demo_key)
    session.add(a)
    session.flush()
    an = _run(session, a, settings, simulate_ai)
    return {"assessment_id": a.id, "analysis_id": an.id, "is_demo": a.is_demo}


@router.post("/assessments", status_code=201)
def create_assessment(payload: AssessmentInput, simulate_ai: bool = False, session: Session = Depends(get_session),
                      settings: Settings = Depends(get_settings)):
    _check_simulate(simulate_ai, settings)
    return _create(session, payload, settings, simulate_ai=simulate_ai)


@router.get("/assessments")
def list_assessments(session: Session = Depends(get_session), limit: int = 50):
    limit = max(1, min(limit, 200))
    rows = session.scalars(select(Assessment).order_by(Assessment.created_at.desc()).limit(limit)).all()
    out = []
    for a in rows:
        latest = a.analyses[-1] if a.analyses else None
        k = latest.result["dashboard"]["kpis"] if latest else {}
        out.append({
            "id": a.id, "company_name": a.company_name, "industry": a.industry, "is_demo": a.is_demo,
            "demo_scenario": a.demo_scenario, "created_at": a.created_at.isoformat(),
            "latest_analysis_id": latest.id if latest else None,
            "processes": len(a.payload.get("processes", [])),
            "annual_net_benefit": k.get("annual_net_benefit"), "readiness": k.get("automation_readiness_score"),
        })
    return out


def _get_assessment(session: Session, assessment_id: str) -> Assessment:
    a = session.get(Assessment, assessment_id)
    if not a:
        raise HTTPException(404, "Assessment not found")
    return a


def _get_analysis(session: Session, analysis_id: str) -> Analysis:
    an = session.get(Analysis, analysis_id)
    if not an:
        raise HTTPException(404, "Analysis not found")
    return an


@router.get("/assessments/{assessment_id}")
def get_assessment(assessment_id: str, session: Session = Depends(get_session)):
    a = _get_assessment(session, assessment_id)
    return {"id": a.id, "is_demo": a.is_demo, "payload": a.payload, "analyses": [x.id for x in a.analyses]}


@router.delete("/assessments/{assessment_id}", status_code=204)
def delete_assessment(assessment_id: str, session: Session = Depends(get_session)):
    a = _get_assessment(session, assessment_id)
    session.delete(a)
    session.add(AuditEvent(event="assessment.deleted", subject_id=assessment_id, detail={}))
    session.commit()


@router.post("/assessments/{assessment_id}/analyze", status_code=201)
def reanalyze(assessment_id: str, simulate_ai: bool = False, session: Session = Depends(get_session),
              settings: Settings = Depends(get_settings)):
    _check_simulate(simulate_ai, settings)
    a = _get_assessment(session, assessment_id)
    an = _run(session, a, settings, simulate_ai)
    return {"assessment_id": a.id, "analysis_id": an.id}


@router.get("/analyses/{analysis_id}")
def get_analysis(analysis_id: str, session: Session = Depends(get_session)):
    an = _get_analysis(session, analysis_id)
    return {"id": an.id, "assessment_id": an.assessment_id, "created_at": an.created_at.isoformat(), **an.result}


@router.get("/analyses/{analysis_id}/report.md", response_class=PlainTextResponse)
def report(analysis_id: str, session: Session = Depends(get_session)):
    an = _get_analysis(session, analysis_id)
    md = to_markdown(an.result, an.result.get("is_demo", False))
    return PlainTextResponse(md, media_type="text/markdown; charset=utf-8",
                             headers={"Content-Disposition": f'attachment; filename="audit-{analysis_id[:8]}.md"'})


def _report_filename(an: Analysis, ext: str) -> str:
    import re

    slug = re.sub(r"[^a-z0-9]+", "-", an.result["company_name"].lower()).strip("-")[:60] or "report"
    return f"ai-audit-{slug}-{an.id[:8]}.{ext}"


@router.get("/analyses/{analysis_id}/report.pdf")
def report_pdf(analysis_id: str, session: Session = Depends(get_session)):
    an = _get_analysis(session, analysis_id)
    return Response(exports.to_pdf(an.result), media_type="application/pdf",
                    headers={"Content-Disposition": f'attachment; filename="{_report_filename(an, "pdf")}"'})


@router.get("/analyses/{analysis_id}/report.csv")
def report_csv(analysis_id: str, session: Session = Depends(get_session)):
    an = _get_analysis(session, analysis_id)
    # UTF-8 BOM so spreadsheet tools detect the encoding
    return Response("\ufeff" + exports.to_csv(an.result), media_type="text/csv; charset=utf-8",
                    headers={"Content-Disposition": f'attachment; filename="{_report_filename(an, "csv")}"'})


class EstimateReview(BaseModel):
    model_config = ConfigDict(extra="forbid")
    decision: str = Field(pattern="^(accept|reject)$")
    reviewer: str = Field(min_length=2, max_length=120)


@router.post("/analyses/{analysis_id}/ai-estimates/{opp_id}/review")
def review_ai_estimate(analysis_id: str, opp_id: str, body: EstimateReview, session: Session = Depends(get_session)):
    """Explicit human review of AI-suggested numbers. Accepted values are recorded alongside — never silently
    replacing — the deterministic figures."""
    an = _get_analysis(session, analysis_id)
    result = dict(an.result)
    opps = [dict(o) for o in result["opportunities"]]
    for o in opps:
        if o["id"] == opp_id:
            if "ai_suggested_estimates" not in o:
                raise HTTPException(409, "This opportunity has no AI-suggested estimates to review")
            est = dict(o["ai_suggested_estimates"])
            if est.get("review_status") != "pending_review":
                raise HTTPException(409, f"Estimate already {est.get('review_status')}")
            est["review_status"] = "accepted" if body.decision == "accept" else "rejected"
            est["reviewed_by"] = body.reviewer
            est["reviewed_at"] = datetime.now(timezone.utc).isoformat()
            o["ai_suggested_estimates"] = est
            break
    else:
        raise HTTPException(404, "Opportunity not found")
    result["opportunities"] = opps
    an.result = result
    session.add(AuditEvent(event="ai_estimate.reviewed", subject_id=analysis_id, detail={"opp": opp_id, "decision": body.decision, "by": body.reviewer}))
    session.commit()
    return {"status": est["review_status"]}


class RoiRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")
    monthly_volume: float | None = Field(default=None, ge=0, le=10_000_000)
    minutes_per_transaction: float | None = Field(default=None, ge=0, le=10_000)
    hourly_cost: float | None = Field(default=None, ge=0, le=2_000)
    automation_rate: float | None = Field(default=None, ge=0, le=1)
    implementation_cost: float | None = Field(default=None, ge=0, le=100_000_000)
    monthly_operating_cost: float | None = Field(default=None, ge=0, le=10_000_000)
    cash_realization_pct: float | None = Field(default=25, ge=0, le=100)


@router.post("/calculate/roi")
def calculate_roi(body: RoiRequest):
    """Standalone deterministic ROI calculator (missing values are treated as 0)."""
    return {name: roi.calculate(**body.model_dump(), scenario=name).as_dict() for name in roi.SCENARIOS}


@router.get("/demo/scenarios")
def demo_scenarios():
    return [
        {"key": k, "sector": SCENARIO_LABELS[k], "company_name": v["company_name"], "industry": v["industry"],
         "employees": v["employees"], "processes": len(v["processes"]), "summary": v.get("_summary", ""),
         "dataset": v.get("_dataset"), "fictional": True}
        for k, v in load_scenarios().items()
    ]


@router.post("/demo/scenarios/{key}/load", status_code=201)
def load_demo(key: str, simulate_ai: bool = False, session: Session = Depends(get_session),
              settings: Settings = Depends(get_settings)):
    _check_simulate(simulate_ai, settings)
    scenarios = load_scenarios()
    if key not in scenarios:
        raise HTTPException(404, "Unknown demo scenario")
    raw = {k: v for k, v in scenarios[key].items() if not k.startswith("_")}
    return _create(session, AssessmentInput.model_validate(raw), settings, demo_key=key, simulate_ai=simulate_ai)
