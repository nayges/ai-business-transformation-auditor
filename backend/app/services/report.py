"""Markdown executive report export."""
from __future__ import annotations


def _money(v) -> str:
    return "n/a" if v is None else f"${v:,.0f}"


def _months(v) -> str:
    return "not reached" if v is None else f"{v:.1f} months"


def _pct(v) -> str:
    return "n/a" if v is None else f"{v:,.0f}%"


def to_markdown(analysis: dict, is_demo: bool) -> str:
    k = analysis["dashboard"]["kpis"]
    lines = [
        f"# AI Business Transformation Audit — {analysis['company_name']}",
        "",
        f"*Industry:* {analysis['industry']}  ",
        f"*Engine:* {analysis['engine_label']}  ",
    ]
    if is_demo:
        lines.append("*Data:* **Fictional demonstration scenario — simulated inputs, calculated estimates.**  ")
    lines += [
        "",
        f"> {analysis['disclaimer']}",
        "",
        "## Executive summary (expected scenario)",
        "",
        "| Metric | Value |",
        "|---|---|",
        f"| Automation readiness | {k['automation_readiness_score']}/100 ({k['readiness_band']}) |",
        f"| Processes analysed | {k['total_processes_analyzed']} |",
        f"| Opportunities (financially justified) | {k['opportunities_identified']} ({k['financially_justified_opportunities']}) |",
        f"| Annual productivity value (capacity) | {_money(k['annual_productivity_value'])} |",
        f"| Annual cash savings (estimated) | {_money(k['annual_cash_savings'])} |",
        f"| Implementation cost | {_money(k['implementation_cost'])} |",
        f"| Payback period | {_months(k['payback_months'])} |",
        f"| First-year ROI | {_pct(k['roi_pct'])} |",
        f"| Hours released / year | {k['annual_hours_released']:,.0f} (~{k['fte_equivalent']:.1f} FTE) |",
        f"| Overall governance risk | {k['overall_governance_risk']} |",
        "",
        "## Scenarios",
        "",
        "| Scenario | Productivity value | Cash savings | Implementation | Net benefit / yr | Payback |",
        "|---|---|---|---|---|---|",
    ]
    for s in analysis["dashboard"]["scenario_comparison"]:
        lines.append(
            f"| {s['scenario'].title()} | {_money(s['annual_productivity_value'])} | {_money(s['annual_cash_savings'])} | "
            f"{_money(s['implementation_cost'])} | {_money(s['annual_net_benefit'])} | {_months(s['payback_months'])} |"
        )
    lines += ["", "## Prioritised opportunities", ""]
    for o in analysis["opportunities"]:
        e = o["scenarios"]["expected"]
        lines += [
            f"### {o['process_name']} ({o['department_label']}) — priority {o['priority_score']}",
            "",
            f"- **Problem:** {o['problem_description']}",
            f"- **Solution:** {o['recommended_solution']}",
            f"- **Tools:** {', '.join(o['recommended_tools'])}",
            f"- **Complexity:** {o['complexity_label']} · **Risk:** {o['risk_level']} · **Timeline:** {o['implementation_weeks']} weeks",
            f"- **Implementation cost:** {_money(o['estimated_implementation_cost'])} · **Operating cost:** {_money(o['estimated_monthly_operating_cost'])}/month",
            f"- **Time saved:** {e['monthly_hours_saved']:,.1f} h/month · **Productivity value:** {_money(e['annual_productivity_value'])}/yr · **Payback:** {_months(e['payback_months'])}",
            f"- **Risks:** {'; '.join(o['risks_and_limitations'])}",
            f"- **Human oversight:** {o['human_oversight']}",
            "",
        ]
    lines += ["## Roadmap", ""]
    for ph in analysis["roadmap"]["phases"]:
        lines.append(f"### {ph['title']}")
        if not ph["items"]:
            lines.append("- (no items)")
        for it in ph["items"]:
            lines.append(f"- **{it['name']}** — {it.get('estimated_weeks', '?')} weeks; roles: {', '.join(it['responsible_roles'])}")
        lines.append("")
    lines += ["## Governance & risk", "", "| Dimension | Level | Key mitigations |", "|---|---|---|"]
    for d in analysis["governance"]["dimensions"]:
        lines.append(f"| {d['dimension']} | {d['level_label']} | {'; '.join(d['mitigations'][:2])} |")
    lines.append("")
    return "\n".join(lines)
