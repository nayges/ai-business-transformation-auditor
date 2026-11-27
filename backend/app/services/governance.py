"""AI governance and risk assessment (deterministic, rule-based)."""
from __future__ import annotations

LEVELS = {1: "Very Low", 2: "Low", 3: "Medium", 4: "High", 5: "Very High"}


def _lvl(x: int) -> int:
    return max(1, min(5, x))


def assess_governance(a: dict, opps: list[dict]) -> dict:
    comp = set(a.get("compliance_requirements", [])) - {"None"}
    personal = bool(a.get("handles_personal_data"))
    tech = a["technology_readiness"]
    data = a["data_availability"]
    llm_opps = [o for o in opps if any("LLM" in t for t in o["recommended_tools"])]
    customer_facing = [o for o in opps if o["category"] in {"customer_inquiry", "communication", "content_creation"}]
    high_risk = [o for o in opps if o["risk_level"] == "High"]
    tools = {t for o in opps for t in o["recommended_tools"]}
    regulated = comp & {"HIPAA", "SOX", "PCI-DSS", "GDPR", "EU AI Act", "PIPEDA"}

    dims = [
        {
            "dimension": "Data privacy",
            "level": _lvl(1 + 2 * personal + (1 if comp & {"GDPR", "PIPEDA", "HIPAA"} else 0) + (1 if llm_opps and personal else 0)),
            "rationale": f"Personal data handled: {'yes' if personal else 'no'}; privacy regimes: {', '.join(sorted(comp & {'GDPR', 'PIPEDA', 'HIPAA'})) or 'none declared'}.",
            "mitigations": ["Data minimisation and field-level redaction before any model call", "Data processing agreements with AI vendors", "Retention limits and access logging"],
            "owner": "Data Protection Officer / Privacy lead",
        },
        {
            "dimension": "Security risks",
            "level": _lvl(1 + (1 if len(opps) > 5 else 0) + (1 if tech <= 2 else 0) + (1 if any(o["category"] == "it_support" for o in opps) else 0) + (1 if personal else 0)),
            "rationale": "Each new integration adds credentials, API surface and automation privileges.",
            "mitigations": ["Least-privilege service accounts and secret vault", "Security review per integration", "Audit logs on automated actions"],
            "owner": "CISO / IT Security",
        },
        {
            "dimension": "AI hallucination risks",
            "level": _lvl(1 + (2 if llm_opps else 0) + (1 if customer_facing else 0) + (1 if data <= 2 else 0)),
            "rationale": f"{len(llm_opps)} opportunities rely on generative AI; {len(customer_facing)} produce customer- or public-facing output.",
            "mitigations": ["Retrieval from approved sources only (RAG)", "Structured outputs with schema validation", "Human approval for external content", "Deterministic calculations for all financial figures"],
            "owner": "AI Product Owner",
        },
        {
            "dimension": "Regulatory considerations",
            "level": _lvl(1 + len(regulated)),
            "rationale": f"Declared frameworks: {', '.join(sorted(comp)) or 'none'}. This is not legal advice.",
            "mitigations": ["Legal/compliance review before production", "Maintain AI system inventory and impact assessments", "Document model and data lineage"],
            "owner": "Legal & Compliance",
        },
        {
            "dimension": "Human oversight",
            "level": _lvl(1 + len(high_risk) + (1 if customer_facing else 0)),
            "rationale": f"{len(high_risk)} high-risk opportunities require mandatory human-in-the-loop controls.",
            "mitigations": ["Human-in-the-loop review queues with confidence thresholds", "Clear escalation paths", "Approval gates for consequential actions (implemented in this app for workflow dispatch)"],
            "owner": "Process owners",
        },
        {
            "dimension": "Vendor dependency",
            "level": _lvl(1 + (1 if len(tools) > 8 else 0) + (1 if llm_opps else 0) + (1 if len(llm_opps) > 3 else 0)),
            "rationale": f"{len(tools)} distinct tool types recommended.",
            "mitigations": ["OpenAI-compatible abstraction to switch model providers", "Prefer open/portable automation (n8n self-hosted)", "Exit clauses and data export rights"],
            "owner": "Procurement / Enterprise Architecture",
        },
        {
            "dimension": "Operational resilience",
            "level": _lvl(1 + (1 if tech <= 2 else 0) + (1 if any(o["implementation_complexity"] >= 4 for o in opps) else 0) + (1 if len(opps) > 6 else 0)),
            "rationale": "Automations become part of critical paths; failures must degrade gracefully to manual processing.",
            "mitigations": ["Documented manual fallback procedures", "Monitoring and alerting on workflow failures", "Staged rollout with rollback plan"],
            "owner": "Operations / IT",
        },
        {
            "dimension": "Data quality",
            "level": _lvl(6 - data),
            "rationale": f"Self-assessed data availability: {data}/5.",
            "mitigations": ["Data quality checks at ingestion", "Master data ownership", "Measure baseline error rates before automation"],
            "owner": "Data owners",
        },
        {
            "dimension": "Employee adoption readiness",
            "level": _lvl(6 - tech + (1 if len(opps) > 6 else 0)),
            "rationale": f"Technology readiness {tech}/5; {len(opps)} processes affected.",
            "mitigations": ["Involve process staff in design", "Training and change champions", "Communicate that released capacity is redeployed, measured transparently"],
            "owner": "HR / Change management",
        },
    ]
    for d in dims:
        d["level_label"] = LEVELS[d["level"]]
    avg = sum(d["level"] for d in dims) / len(dims)
    overall = "High" if avg >= 3.5 else "Medium" if avg >= 2.5 else "Low"
    return {
        "dimensions": dims,
        "average_level": round(avg, 2),
        "overall_level": overall,
        "required_controls": [
            "No AI-generated financial estimate replaces deterministic calculations without review",
            "Consequential automated actions require recorded human approval",
            "Prompt-injection screening of all free-text inputs sent to AI models",
            "Secrets kept in environment variables / vault, never in code",
        ],
    }
