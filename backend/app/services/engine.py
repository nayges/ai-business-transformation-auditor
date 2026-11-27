"""Deterministic recommendation engine (demo-mode default; always used for financials).

Given a validated assessment it produces automation opportunities, deterministic ROI for three
scenarios, readiness/priority scores, a roadmap, a governance assessment and dashboard data.
No randomness and no external calls: identical input -> identical output.
"""
from __future__ import annotations

import math

from . import roi
from .catalog import CATALOG, COMPLEXITY_LABELS, DEPARTMENT_LABELS, SENSITIVE_CATEGORIES
from .governance import assess_governance
from .roadmap import build_roadmap

ENGINE_NAME = "deterministic-rules-v1"
STRICT_COMPLIANCE = {"HIPAA", "SOX", "PCI-DSS", "GDPR", "EU AI Act"}


def readiness_score(a: dict) -> dict:
    tech = (a["technology_readiness"] - 1) / 4
    data = (a["data_availability"] - 1) / 4
    systems = min(len(a.get("existing_systems", [])), 8) / 8
    strict = len(set(a.get("compliance_requirements", [])) & STRICT_COMPLIANCE)
    compliance = max(0.0, 1 - 0.2 * strict)
    procs = a["processes"]
    documented = sum(1 for p in procs if len(p.get("description", "")) >= 20) / len(procs)
    components = {
        "technology_readiness": round(tech * 100, 1),
        "data_availability": round(data * 100, 1),
        "system_landscape": round(systems * 100, 1),
        "compliance_burden_inverse": round(compliance * 100, 1),
        "process_documentation": round(documented * 100, 1),
    }
    weights = {
        "technology_readiness": 0.30,
        "data_availability": 0.30,
        "system_landscape": 0.15,
        "compliance_burden_inverse": 0.10,
        "process_documentation": 0.15,
    }
    score = sum(components[k] * w for k, w in weights.items())
    band = "High" if score >= 70 else "Moderate" if score >= 45 else "Low"
    return {"score": round(score, 1), "band": band, "components": components, "weights": weights}


def _risk(p: dict, a: dict, complexity: int) -> tuple[str, int, list[str]]:
    points = 0
    reasons = []
    cat = p["category"]
    if cat in SENSITIVE_CATEGORIES and (a.get("handles_personal_data") or a.get("compliance_requirements")):
        points += 2
        reasons.append("Processes sensitive or regulated data")
    strict = set(a.get("compliance_requirements", [])) & STRICT_COMPLIANCE
    if strict:
        points += 1
        reasons.append(f"Strict compliance scope: {', '.join(sorted(strict))}")
    if cat in {"customer_inquiry", "communication", "content_creation"}:
        points += 1
        reasons.append("Output can reach customers or the public")
    if complexity >= 4:
        points += 1
        reasons.append("High implementation complexity")
    if a["data_availability"] <= 2:
        points += 1
        reasons.append("Limited data availability/quality")
    level = "High" if points >= 4 else "Medium" if points >= 2 else "Low"
    return level, points, reasons


def build_opportunities(a: dict) -> list[dict]:
    opps = []
    data_factor = 0.85 + 0.05 * (a["data_availability"] - 1)  # 0.85 .. 1.05
    for idx, p in enumerate(a["processes"]):
        t = CATALOG[p["category"]]
        n_sys = len(p.get("systems_involved", []))
        complexity = t["complexity"]
        if n_sys >= 3:
            complexity += 1
        if a["technology_readiness"] <= 2:
            complexity += 1
        complexity = min(5, complexity)
        extra = complexity - t["complexity"]
        rates = {k: round(min(0.9, v * data_factor), 3) for k, v in t["automation_rates"].items()}
        impl_cost = (t["base_cost"] + t["per_system_cost"] * n_sys) * (1 + 0.15 * extra)
        volume = roi.safe_number(p.get("monthly_volume"))
        opex = t["opex_base"] + t["opex_per_1k"] * volume / 1000
        hourly = p.get("hourly_cost") or a["default_hourly_cost"]
        scenarios = {}
        for name, sc in roi.SCENARIOS.items():
            scenarios[name] = roi.calculate(
                monthly_volume=volume,
                minutes_per_transaction=p.get("avg_minutes_per_transaction"),
                hourly_cost=hourly,
                automation_rate=rates[sc.automation_rate_key],
                implementation_cost=impl_cost,
                monthly_operating_cost=opex,
                cash_realization_pct=a.get("cash_realization_pct", 25),
                scenario=name,
            ).as_dict()
        risk_level, risk_points, risk_reasons = _risk(p, a, complexity)
        weeks = max(4, math.ceil(t["weeks"] * (1 + 0.25 * extra)))
        exp = scenarios["expected"]
        error_rate = roi.safe_number(p.get("error_rate_pct"))
        rework_hours = exp["current_monthly_hours"] * error_rate / 100
        opps.append(
            {
                "id": f"opp-{idx + 1}",
                "process_name": p["name"],
                "department": p["department"],
                "department_label": DEPARTMENT_LABELS[p["department"]],
                "category": p["category"],
                "problem_description": t["problem"] + (f" Context: {p['description']}" if p.get("description") else ""),
                "recommended_solution": t["solution"],
                "recommended_tools": t["tools"],
                "implementation_complexity": complexity,
                "complexity_label": COMPLEXITY_LABELS[complexity],
                "estimated_implementation_cost": round(impl_cost, 2),
                "estimated_monthly_operating_cost": round(opex, 2),
                "automation_rates": rates,
                "hourly_cost_used": hourly,
                "estimated_time_savings_hours_per_month": exp["monthly_hours_saved"],
                "expected_annual_productivity_value": exp["annual_productivity_value"],
                "expected_annual_cash_savings": exp["annual_cash_savings"],
                "scenarios": scenarios,
                "quality_note": (
                    f"Current error rate {error_rate:g}% implies ~{rework_hours:.1f} h/month of rework; "
                    "quality improvements are not monetised in the ROI."
                    if error_rate > 0
                    else "No error rate supplied; quality benefits not estimated."
                ),
                "risks_and_limitations": t["risks"] + risk_reasons,
                "risk_level": risk_level,
                "risk_points": risk_points,
                "human_oversight": t["oversight"],
                "implementation_weeks": weeks,
                "implementation_timeline": _timeline(weeks),
                "financially_justified": exp["annual_net_benefit"] > 0,
                "estimate_source": "deterministic",
            }
        )
    _score(opps)
    opps.sort(key=lambda o: (-o["priority_score"], o["id"]))
    return opps


def _timeline(weeks: int) -> list[dict]:
    """Split the duration into four phases whose durations sum exactly to ``max(weeks, 4)``."""
    split = [("Discovery & design", 0.15), ("Build & integrate", 0.5), ("Pilot with human review", 0.25), ("Rollout & handover", 0.10)]
    total = max(weeks, len(split))
    out, start, cum = [], 0, 0.0
    for i, (name, share) in enumerate(split):
        cum += share
        remaining_phases = len(split) - i - 1
        end = total if remaining_phases == 0 else round(total * cum)
        end = max(end, start + 1)  # at least one week per phase
        end = min(end, total - remaining_phases)  # leave room for later phases
        out.append({"phase": name, "start_week": start + 1, "duration_weeks": end - start})
        start = end
    return out


def _score(opps: list[dict]) -> None:
    max_net = max((max(0.0, o["scenarios"]["expected"]["annual_net_benefit"]) for o in opps), default=0.0)
    for o in opps:
        exp = o["scenarios"]["expected"]
        value = max(0.0, exp["annual_net_benefit"]) / max_net if max_net > 0 else 0.0
        ease = (5 - o["implementation_complexity"]) / 4
        pb = exp["payback_months"]
        payback_score = 0.0 if pb is None else max(0.0, 1 - min(pb, 24) / 24)
        risk_inv = 1 - min(o["risk_points"], 5) / 5
        score = 100 * (0.40 * value + 0.25 * ease + 0.20 * payback_score + 0.15 * risk_inv)
        o["priority_score"] = round(score, 1)
        o["priority_components"] = {
            "value": round(value, 3), "ease": round(ease, 3), "payback": round(payback_score, 3), "risk_inverse": round(risk_inv, 3)
        }
        o["value_score"] = round(value * 100, 1)
        o["effort_score"] = round((o["implementation_complexity"] - 1) / 4 * 100, 1)
        high_value = value >= 0.4
        low_effort = o["implementation_complexity"] <= 2
        o["quadrant"] = (
            "Quick win" if high_value and low_effort
            else "Strategic project" if high_value
            else "Fill-in" if low_effort
            else "Reconsider"
        )


def build_dashboard(a: dict, opps: list[dict], portfolio: dict, readiness: dict, governance: dict) -> dict:
    dept: dict[str, dict] = {}
    for o in opps:
        e = o["scenarios"]["expected"]
        d = dept.setdefault(o["department"], {
            "department": o["department"], "label": o["department_label"], "current_hours": 0.0, "hours_saved": 0.0,
            "annual_productivity_value": 0.0, "opportunities": 0,
        })
        d["current_hours"] += e["current_monthly_hours"]
        d["hours_saved"] += e["monthly_hours_saved"]
        d["annual_productivity_value"] += e["annual_productivity_value"]
        d["opportunities"] += 1
    for d in dept.values():
        d["automation_potential_pct"] = round(d["hours_saved"] / d["current_hours"] * 100, 1) if d["current_hours"] > 0 else 0.0
        for k in ("current_hours", "hours_saved", "annual_productivity_value"):
            d[k] = round(d[k], 2)
    risk_dist = {lvl: sum(1 for o in opps if o["risk_level"] == lvl) for lvl in ("Low", "Medium", "High")}
    exp = portfolio["expected"]
    return {
        "kpis": {
            "automation_readiness_score": readiness["score"],
            "readiness_band": readiness["band"],
            "total_processes_analyzed": len(a["processes"]),
            "opportunities_identified": len(opps),
            "financially_justified_opportunities": sum(1 for o in opps if o["financially_justified"]),
            "annual_productivity_value": exp["annual_productivity_value"],
            "annual_cash_savings": exp["annual_cash_savings"],
            "annual_net_benefit": exp["annual_net_benefit"],
            "implementation_cost": exp["implementation_cost"],
            "payback_months": exp["payback_months"],
            "roi_pct": exp["roi_pct"],
            "annual_hours_released": exp["annual_hours_released"],
            "fte_equivalent": exp["fte_equivalent"],
            "overall_governance_risk": governance["overall_level"],
        },
        "department_potential": sorted(dept.values(), key=lambda d: -d["hours_saved"]),
        "risk_distribution": [{"level": k, "count": v} for k, v in risk_dist.items()],
        "priority_matrix": [
            {"id": o["id"], "name": o["process_name"], "value_score": o["value_score"], "effort_score": o["effort_score"],
             "priority_score": o["priority_score"], "quadrant": o["quadrant"], "risk_level": o["risk_level"]}
            for o in opps
        ],
        "before_after": [
            {"process": o["process_name"], "before_hours": o["scenarios"]["expected"]["current_monthly_hours"],
             "after_hours": round(o["scenarios"]["expected"]["current_monthly_hours"] - o["scenarios"]["expected"]["monthly_hours_saved"], 2)}
            for o in opps
        ],
        "scenario_comparison": [
            {"scenario": k, "annual_productivity_value": v["annual_productivity_value"], "annual_cash_savings": v["annual_cash_savings"],
             "implementation_cost": v["implementation_cost"], "annual_net_benefit": v["annual_net_benefit"], "payback_months": v["payback_months"]}
            for k, v in portfolio.items()
        ],
    }


TOOL_CATEGORIES = {
    "n8n": "Workflow orchestration",
    "n8n orchestration": "Workflow orchestration",
    "n8n scheduled workflows": "Workflow orchestration",
    "OpenAI-compatible LLM": "Generative AI",
    "OpenAI-compatible LLM (structured output)": "Generative AI",
    "LLM drafting": "Generative AI",
    "LLM summary (draft only)": "Generative AI",
    "LLM ticket triage": "Generative AI",
    "RAG over approved knowledge base": "Generative AI",
}


def build_tech_stack(opps: list[dict]) -> list[dict]:
    """Aggregate recommended tools across opportunities (most widely used first)."""
    stack: dict[str, dict] = {}
    for o in opps:
        for tool in o["recommended_tools"]:
            t = stack.setdefault(tool, {"tool": tool, "category": TOOL_CATEGORIES.get(tool, "Integration / application"),
                                        "opportunities": [], "departments": set()})
            t["opportunities"].append(o["process_name"])
            t["departments"].add(o["department_label"])
    out = []
    for t in stack.values():
        out.append({**t, "departments": sorted(t["departments"]), "count": len(t["opportunities"])})
    return sorted(out, key=lambda t: (-t["count"], t["tool"]))


def assessment_summary(a: dict) -> dict:
    return {
        "company_name": a["company_name"],
        "industry": a["industry"],
        "employees": a["employees"],
        "revenue_range": a["revenue_range"],
        "departments": [DEPARTMENT_LABELS[d] for d in a["departments"]],
        "existing_systems": a.get("existing_systems", []),
        "bottlenecks": a.get("bottlenecks", []),
        "technology_readiness": a["technology_readiness"],
        "data_availability": a["data_availability"],
        "compliance_requirements": a.get("compliance_requirements", []),
        "handles_personal_data": a.get("handles_personal_data", False),
        "default_hourly_cost": a["default_hourly_cost"],
        "cash_realization_pct": a.get("cash_realization_pct", 25),
        "processes": [
            {"name": p["name"], "department": DEPARTMENT_LABELS[p["department"]], "category": p["category"],
             "monthly_volume": p["monthly_volume"], "avg_minutes_per_transaction": p["avg_minutes_per_transaction"],
             "hourly_cost": p.get("hourly_cost") or a["default_hourly_cost"], "error_rate_pct": p.get("error_rate_pct", 0)}
            for p in a["processes"]
        ],
    }


def assumptions(a: dict) -> list[str]:
    sc = roi.SCENARIOS
    return [
        "All figures are planning estimates calculated from the assessment inputs and the documented rule base "
        "(ROI_METHODOLOGY.md); they are not measured outcomes.",
        "Automation rates and cost parameters per process type are planning assumptions, not benchmarks from real deployments.",
        "Scenarios: " + "; ".join(
            f"{k} = {v.automation_rate_key} automation rate, {v.adoption_factor:.0%} adoption, costs x{v.cost_multiplier}" for k, v in sc.items()
        ) + ".",
        f"Productivity value = released hours x fully loaded hourly cost (default ${a['default_hourly_cost']:g}/h); it represents capacity, not cash.",
        f"Cash savings assume {a.get('cash_realization_pct', 25):g}% of released capacity is converted into actual spend reduction.",
        "FTE equivalent uses 1,760 working hours per year.",
        "No discounting (NPV/IRR), taxes, inflation, revenue uplift or quality benefits are modelled; error rates are reported as rework hours only.",
        "Governance ratings are a structured starting point and not legal or compliance advice.",
    ]


def analyze(a: dict) -> dict:
    """Run the full deterministic analysis on a validated assessment dict (``AssessmentInput.model_dump(mode='json')``)."""
    opps = build_opportunities(a)
    portfolio = {}
    for name in roi.SCENARIOS:
        results = [roi.RoiResult(**o["scenarios"][name]) for o in opps]
        portfolio[name] = roi.aggregate(results, name)
    readiness = readiness_score(a)
    governance = assess_governance(a, opps)
    roadmap = build_roadmap(a, opps)
    dashboard = build_dashboard(a, opps, portfolio, readiness, governance)
    return {
        "engine": ENGINE_NAME,
        "engine_label": "Deterministic rule-based engine (no AI model used)",
        "company_name": a["company_name"],
        "industry": a["industry"],
        "assessment_summary": assessment_summary(a),
        "readiness": readiness,
        "opportunities": opps,
        "tech_stack": build_tech_stack(opps),
        "assumptions": assumptions(a),
        "portfolio": portfolio,
        "roadmap": roadmap,
        "governance": governance,
        "dashboard": dashboard,
        "disclaimer": (
            "All figures are planning estimates calculated from the inputs and documented assumptions "
            "(ROI_METHODOLOGY.md). Productivity value represents released capacity, not guaranteed cash savings. "
            "Results are not measured outcomes."
        ),
    }
