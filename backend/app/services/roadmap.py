"""Prioritised implementation roadmap (deterministic)."""
from __future__ import annotations

PHASES = [
    ("quick_wins", "Quick wins (weeks 1-4)"),
    ("first_30_days", "First 30 days"),
    ("first_90_days", "First 90 days"),
    ("six_months", "Six-month implementation"),
    ("long_term", "Long-term transformation (6-18 months)"),
]

ROLES = {
    1: ["Automation engineer", "Process owner"],
    2: ["Automation engineer", "Process owner", "Business analyst"],
    3: ["Solution architect", "Automation engineer", "Process owner", "Data analyst"],
    4: ["Solution architect", "2x Automation engineers", "Integration developer", "Process owner", "Security reviewer"],
    5: ["Programme manager", "Solution architect", "ML engineer", "Integration developers", "Process owner", "Compliance officer"],
}


def _phase(o: dict) -> str:
    c, w, risk = o["implementation_complexity"], o["implementation_weeks"], o["risk_level"]
    if not o["financially_justified"]:
        return "long_term"
    if o["quadrant"] == "Quick win" and w <= 4 and risk != "High":
        return "quick_wins"
    if c <= 2 and w <= 5:
        return "first_30_days"
    if c <= 3 and w <= 8:
        return "first_90_days"
    if c <= 4:
        return "six_months"
    return "long_term"


def build_roadmap(a: dict, opps: list[dict]) -> dict:
    phases = {key: {"key": key, "title": title, "items": []} for key, title in PHASES}
    foundation = {
        "name": "Foundation: governance, data access & automation platform",
        "opportunity_id": None,
        "dependencies": [],
        "resources": "1 solution architect, 1 automation engineer (part-time), security reviewer",
        "responsible_roles": ["Executive sponsor", "Solution architect", "CISO"],
        "milestones": ["AI usage policy approved", "n8n / integration platform provisioned", "Baseline metrics captured"],
        "success_metrics": ["Baseline hours and error rates recorded for every in-scope process"],
        "estimated_weeks": 3,
    }
    phases["quick_wins"]["items"].append(foundation)
    for o in opps:
        key = _phase(o)
        deps = ["Foundation: governance, data access & automation platform"]
        if o["risk_level"] == "High":
            deps.append("Privacy/compliance impact assessment")
        if o["implementation_complexity"] >= 3:
            deps.append("API access to: " + (", ".join(o["recommended_tools"][-2:])))
        exp = o["scenarios"]["expected"]
        phases[key]["items"].append({
            "name": f"{o['process_name']} — {o['category'].replace('_', ' ')} automation",
            "opportunity_id": o["id"],
            "department": o["department_label"],
            "priority_score": o["priority_score"],
            "dependencies": deps,
            "resources": ", ".join(ROLES[o["implementation_complexity"]]),
            "responsible_roles": ROLES[o["implementation_complexity"]][:3],
            "milestones": [t["phase"] for t in o["implementation_timeline"]],
            "success_metrics": [
                f"Monthly hours on process reduced by >= {exp['monthly_hours_saved']:.0f} h (expected scenario)",
                "Error/rework rate below baseline",
                "Human-review override rate tracked and trending down",
            ],
            "estimated_weeks": o["implementation_weeks"],
            "estimated_cost": o["estimated_implementation_cost"],
        })
    phases["long_term"]["items"].append({
        "name": "Scale: AI operating model & continuous improvement",
        "opportunity_id": None,
        "dependencies": ["Results from pilots in earlier phases"],
        "resources": "AI centre of excellence (2-4 FTE)",
        "responsible_roles": ["Executive sponsor", "AI CoE lead", "Finance business partner"],
        "milestones": ["Benefits realisation review", "Model/vendor review", "Next-wave process discovery"],
        "success_metrics": ["Realised vs estimated benefits reported quarterly"],
        "estimated_weeks": 26,
    })
    return {"phases": list(phases.values())}
