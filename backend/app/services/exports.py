"""PDF and CSV executive report exports.

Both formats contain the same eight sections:
executive summary, business assessment, automation opportunities, financial projections,
risk assessment, recommended technology stack, transformation roadmap, assumptions & limitations.
All values come from the stored (deterministic) analysis result.
"""
from __future__ import annotations

import csv
import io
from datetime import datetime, timezone

from reportlab.graphics.charts.barcharts import VerticalBarChart
from reportlab.graphics.charts.legends import Legend
from reportlab.graphics.shapes import Drawing
from reportlab.lib import colors
from reportlab.lib.enums import TA_LEFT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import mm
from reportlab.platypus import KeepTogether, PageBreak, Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle
from xml.sax.saxutils import escape

SECTIONS = [
    "Executive summary",
    "Business assessment",
    "Automation opportunities",
    "Financial projections",
    "Risk assessment",
    "Recommended technology stack",
    "Transformation roadmap",
    "Assumptions and limitations",
]

SCENARIO_ORDER = ["conservative", "expected", "optimistic"]  # JSONB does not preserve key order

SCENARIO_METRICS = [
    ("annual_hours_released", "Annual hours released", "h"),
    ("fte_equivalent", "FTE equivalent", "FTE"),
    ("annual_productivity_value", "Annual productivity value (capacity)", "USD"),
    ("annual_cash_savings", "Annual cash savings (estimated)", "USD"),
    ("implementation_cost", "Implementation cost", "USD"),
    ("annual_operating_cost", "Annual operating cost", "USD"),
    ("annual_net_benefit", "Annual net benefit", "USD"),
    ("annual_net_cash_benefit", "Annual net cash benefit", "USD"),
    ("payback_months", "Payback period", "months"),
    ("roi_pct", "First-year ROI", "%"),
    ("three_year_roi_pct", "Three-year ROI", "%"),
]


def _money(v) -> str:
    return "n/a" if v is None else f"${v:,.0f}"


def _months(v) -> str:
    return "not reached" if v is None else f"{v:.1f} months"


def _pct(v) -> str:
    return "n/a" if v is None else f"{v:,.0f}%"


def _fmt(v, unit: str) -> str:
    if unit == "USD":
        return _money(v)
    if unit == "months":
        return _months(v)
    if unit == "%":
        return _pct(v)
    if unit == "FTE":
        return "n/a" if v is None else f"{v:.1f}"
    return "n/a" if v is None else f"{v:,.0f}"


def _kpi_rows(a: dict) -> list[tuple[str, str]]:
    k = a["dashboard"]["kpis"]
    return [
        ("Automation readiness", f"{k['automation_readiness_score']}/100 ({k['readiness_band']})"),
        ("Processes analysed", str(k["total_processes_analyzed"])),
        ("Opportunities identified (financially justified)", f"{k['opportunities_identified']} ({k['financially_justified_opportunities']})"),
        ("Annual productivity value (capacity, expected)", _money(k["annual_productivity_value"])),
        ("Annual cash savings (estimated, expected)", _money(k["annual_cash_savings"])),
        ("Annual net benefit (expected)", _money(k["annual_net_benefit"])),
        ("Implementation cost (expected)", _money(k["implementation_cost"])),
        ("Payback period (expected)", _months(k["payback_months"])),
        ("First-year ROI (expected)", _pct(k["roi_pct"])),
        ("Hours released per year", f"{k['annual_hours_released']:,.0f} (~{k['fte_equivalent']:.1f} FTE)"),
        ("Overall governance risk", str(k["overall_governance_risk"])),
    ]


def _data_label(a: dict) -> str:
    return ("FICTIONAL DEMONSTRATION DATA - simulated inputs, calculated estimates"
            if a.get("is_demo") else "Customer-provided inputs - calculated estimates")


# ---------------------------------------------------------------- CSV

def _safe_cell(value):
    """Neutralise spreadsheet formula injection (OWASP): text starting with = + - @ is prefixed with '."""
    if isinstance(value, str) and value[:1] in ("=", "+", "-", "@", "\t", "\r"):
        return "'" + value
    return value


def to_csv(a: dict) -> str:
    buf = io.StringIO()
    w = csv.writer(buf)
    w.writerow(["section", "subject", "field", "value"])

    def row(section, subject, field, value):
        w.writerow([_safe_cell(section), _safe_cell(subject), _safe_cell(field), "" if value is None else _safe_cell(value)])

    s = SECTIONS
    row(s[0], a["company_name"], "Report generated (UTC)", datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M"))
    row(s[0], a["company_name"], "Data", _data_label(a))
    row(s[0], a["company_name"], "Engine", a["engine_label"])
    for field, value in _kpi_rows(a):
        row(s[0], a["company_name"], field, value)

    asum = a.get("assessment_summary", {})
    for field in ("industry", "employees", "revenue_range", "technology_readiness", "data_availability",
                  "default_hourly_cost", "cash_realization_pct", "handles_personal_data"):
        row(s[1], "Company profile", field, asum.get(field))
    row(s[1], "Company profile", "departments", "; ".join(asum.get("departments", [])))
    row(s[1], "Company profile", "existing_systems", "; ".join(asum.get("existing_systems", [])))
    row(s[1], "Company profile", "compliance_requirements", "; ".join(asum.get("compliance_requirements", [])))
    for b in asum.get("bottlenecks", []):
        row(s[1], "Bottleneck", "description", b)
    for p in asum.get("processes", []):
        for field in ("department", "category", "monthly_volume", "avg_minutes_per_transaction", "hourly_cost", "error_rate_pct"):
            row(s[1], f"Process: {p['name']}", field, p.get(field))

    for i, o in enumerate(a["opportunities"], 1):
        subj = f"#{i} {o['process_name']}"
        e = o["scenarios"]["expected"]
        for field, value in [
            ("department", o["department_label"]), ("priority_score", o["priority_score"]), ("quadrant", o["quadrant"]),
            ("problem", o["problem_description"]), ("recommended_solution", o["recommended_solution"]),
            ("recommended_tools", "; ".join(o["recommended_tools"])), ("complexity", o["complexity_label"]),
            ("implementation_cost_usd", o["estimated_implementation_cost"]),
            ("monthly_operating_cost_usd", o["estimated_monthly_operating_cost"]),
            ("monthly_hours_saved_expected", e["monthly_hours_saved"]),
            ("annual_productivity_value_usd_expected", e["annual_productivity_value"]),
            ("annual_cash_savings_usd_expected", e["annual_cash_savings"]),
            ("payback_months_expected", e["payback_months"]), ("risk_level", o["risk_level"]),
            ("risks", "; ".join(o["risks_and_limitations"])), ("human_oversight", o["human_oversight"]),
            ("implementation_weeks", o["implementation_weeks"]),
        ]:
            row(s[2], subj, field, value)
        if o.get("ai_suggested_estimates"):
            est = o["ai_suggested_estimates"]
            row(s[2], subj, "ai_suggested_implementation_cost (not used in totals)", est.get("implementation_cost"))
            row(s[2], subj, "ai_suggested_monthly_hours_saved (not used in totals)", est.get("monthly_hours_saved"))
            row(s[2], subj, "ai_suggestion_review_status", est.get("review_status"))

    for scen in SCENARIO_ORDER:
        p = a["portfolio"][scen]
        for key, label, unit in SCENARIO_METRICS:
            row(s[3], f"Portfolio - {scen}", f"{label} ({unit})", p.get(key))
    for o in a["opportunities"]:
        for scen in SCENARIO_ORDER:
            r = o["scenarios"][scen]
            for key in ("monthly_hours_saved", "annual_productivity_value", "annual_cash_savings", "implementation_cost",
                        "annual_net_benefit", "payback_months", "roi_pct"):
                row(s[3], f"{o['process_name']} - {scen}", key, r.get(key))

    g = a["governance"]
    row(s[4], "Overall", "level", f"{g['overall_level']} (average {g['average_level']}/5)")
    for d in g["dimensions"]:
        row(s[4], d["dimension"], "level", f"{d['level']}/5 {d['level_label']}")
        row(s[4], d["dimension"], "rationale", d["rationale"])
        row(s[4], d["dimension"], "mitigations", "; ".join(d["mitigations"]))
        row(s[4], d["dimension"], "owner", d["owner"])
    for c in g["required_controls"]:
        row(s[4], "Required control", "control", c)

    for t in a.get("tech_stack", []):
        row(s[5], t["tool"], "category", t["category"])
        row(s[5], t["tool"], "used_by_opportunities", "; ".join(t["opportunities"]))
        row(s[5], t["tool"], "departments", "; ".join(t["departments"]))

    for ph in a["roadmap"]["phases"]:
        for it in ph["items"]:
            subj = f"{ph['title']}: {it['name']}"
            row(s[6], subj, "estimated_weeks", it.get("estimated_weeks"))
            row(s[6], subj, "responsible_roles", "; ".join(it["responsible_roles"]))
            row(s[6], subj, "resources", it["resources"])
            row(s[6], subj, "dependencies", "; ".join(it["dependencies"]))
            row(s[6], subj, "milestones", " -> ".join(it["milestones"]))
            row(s[6], subj, "success_metrics", "; ".join(it["success_metrics"]))

    for i, text in enumerate(a.get("assumptions", []), 1):
        row(s[7], f"Assumption {i}", "text", text)
    row(s[7], "Disclaimer", "text", a["disclaimer"])
    return buf.getvalue()


# ---------------------------------------------------------------- PDF

INDIGO = colors.HexColor("#4f46e5")
SLATE = colors.HexColor("#334155")
LIGHT = colors.HexColor("#eef2ff")


def _styles():
    ss = getSampleStyleSheet()
    return {
        "title": ParagraphStyle("t", parent=ss["Title"], fontSize=18, textColor=colors.HexColor("#0f172a"), alignment=TA_LEFT),
        "h1": ParagraphStyle("h1", parent=ss["Heading1"], fontSize=14, textColor=INDIGO, spaceBefore=8, spaceAfter=6),
        "h2": ParagraphStyle("h2", parent=ss["Heading2"], fontSize=11, textColor=SLATE, spaceBefore=6, spaceAfter=3),
        "body": ParagraphStyle("b", parent=ss["BodyText"], fontSize=8.5, leading=11),
        "small": ParagraphStyle("s", parent=ss["BodyText"], fontSize=7.5, leading=9.5, textColor=colors.HexColor("#475569")),
        "banner": ParagraphStyle("ban", parent=ss["BodyText"], fontSize=8.5, textColor=colors.HexColor("#92400e"),
                                 backColor=colors.HexColor("#fef3c7"), borderPadding=4, leading=11),
    }


def _table(data, widths, st, header=True):
    rows = [[Paragraph(escape(str(c)), st["body"]) for c in r] for r in data]
    t = Table(rows, colWidths=widths, repeatRows=1 if header else 0)
    style = [
        ("GRID", (0, 0), (-1, -1), 0.25, colors.HexColor("#cbd5e1")),
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("TOPPADDING", (0, 0), (-1, -1), 2),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 2),
    ]
    if header:
        style.append(("BACKGROUND", (0, 0), (-1, 0), LIGHT))
    t.setStyle(TableStyle(style))
    return t


def _scenario_chart(a: dict) -> Drawing:
    sc = a["dashboard"]["scenario_comparison"]
    d = Drawing(170 * mm, 62 * mm)
    ch = VerticalBarChart()
    ch.x, ch.y, ch.width, ch.height = 15 * mm, 10 * mm, 110 * mm, 46 * mm
    ch.data = [
        [s["annual_productivity_value"] / 1000 for s in sc],
        [s["annual_cash_savings"] / 1000 for s in sc],
        [s["implementation_cost"] / 1000 for s in sc],
    ]
    ch.categoryAxis.categoryNames = [s["scenario"].title() for s in sc]
    ch.valueAxis.valueMin = 0
    ch.valueAxis.labelTextFormat = "$%dk"
    for i, c in enumerate([colors.HexColor("#818cf8"), colors.HexColor("#10b981"), colors.HexColor("#f59e0b")]):
        ch.bars[i].fillColor = c
    d.add(ch)
    lg = Legend()
    lg.x, lg.y = 132 * mm, 45 * mm
    lg.fontSize = 7
    lg.colorNamePairs = [(colors.HexColor("#818cf8"), "Productivity value"), (colors.HexColor("#10b981"), "Cash savings"),
                         (colors.HexColor("#f59e0b"), "Implementation cost")]
    d.add(lg)
    return d


def to_pdf(a: dict) -> bytes:
    st = _styles()
    buf = io.BytesIO()
    doc = SimpleDocTemplate(buf, pagesize=A4, leftMargin=14 * mm, rightMargin=14 * mm, topMargin=14 * mm, bottomMargin=14 * mm,
                            title=f"AI Business Transformation Audit - {a['company_name']}", author="AI Business Transformation Auditor")
    W = doc.width
    el = []

    def footer(canvas, _doc):
        canvas.saveState()
        canvas.setFont("Helvetica", 7)
        canvas.setFillColor(colors.HexColor("#64748b"))
        canvas.drawString(14 * mm, 8 * mm, "Planning-grade estimates - deterministic calculations (ROI_METHODOLOGY.md)")
        canvas.drawRightString(A4[0] - 14 * mm, 8 * mm, f"Page {_doc.page}")
        canvas.restoreState()

    el.append(Paragraph(escape(f"AI Business Transformation Audit - {a['company_name']}"), st["title"]))
    el.append(Paragraph(escape(f"{a['industry']} | Engine: {a['engine_label']} | Generated "
                               f"{datetime.now(timezone.utc).strftime('%Y-%m-%d %H:%M UTC')}"), st["small"]))
    el.append(Spacer(1, 4))
    el.append(Paragraph(escape(_data_label(a)), st["banner"]))
    el.append(Spacer(1, 6))

    # 1 Executive summary
    el.append(Paragraph("1. Executive summary", st["h1"]))
    el.append(_table([["Metric", "Value"], *_kpi_rows(a)], [W * 0.6, W * 0.4], st))
    el.append(Spacer(1, 4))
    top = a["opportunities"][:3]
    if top:
        el.append(Paragraph(escape("Top priorities: " + "; ".join(
            f"{o['process_name']} (priority {o['priority_score']}, {o['risk_level'].lower()} risk)" for o in top)), st["body"]))

    # 2 Business assessment
    asum = a.get("assessment_summary", {})
    el.append(Paragraph("2. Business assessment", st["h1"]))
    el.append(_table([
        ["Field", "Value"],
        ["Industry", asum.get("industry", "")],
        ["Employees / revenue range", f"{asum.get('employees', '')} / {asum.get('revenue_range', '')}"],
        ["Departments", ", ".join(asum.get("departments", []))],
        ["Existing systems", ", ".join(asum.get("existing_systems", []))],
        ["Technology readiness / data availability", f"{asum.get('technology_readiness')}/5 / {asum.get('data_availability')}/5"],
        ["Compliance", ", ".join(asum.get("compliance_requirements", [])) or "none declared"],
        ["Personal data handled", "yes" if asum.get("handles_personal_data") else "no"],
        ["Bottlenecks", "; ".join(asum.get("bottlenecks", [])) or "-"],
    ], [W * 0.35, W * 0.65], st))
    el.append(Spacer(1, 4))
    el.append(_table([["Process", "Department", "Volume/mo", "Min/tx", "$/h", "Error %"]] + [
        [p["name"], p["department"], f"{p['monthly_volume']:,.0f}", f"{p['avg_minutes_per_transaction']:g}", f"{p['hourly_cost']:g}", f"{p['error_rate_pct']:g}"]
        for p in asum.get("processes", [])], [W * 0.34, W * 0.2, W * 0.12, W * 0.1, W * 0.1, W * 0.14], st))

    # 3 Opportunities
    el.append(PageBreak())
    el.append(Paragraph("3. Automation opportunities (sorted by priority)", st["h1"]))
    for i, o in enumerate(a["opportunities"], 1):
        e = o["scenarios"]["expected"]
        block = [
            Paragraph(escape(f"{i}. {o['process_name']} - {o['department_label']} | priority {o['priority_score']} | "
                             f"{o['quadrant']} | {o['risk_level']} risk | {o['complexity_label']} complexity"), st["h2"]),
            _table([
                ["Problem", o["problem_description"]],
                ["Recommended automation", o["recommended_solution"]],
                ["Tools", ", ".join(o["recommended_tools"])],
                ["Costs", f"{_money(o['estimated_implementation_cost'])} implementation, {_money(o['estimated_monthly_operating_cost'])}/month operating"],
                ["Benefits (expected)", f"{e['monthly_hours_saved']:,.1f} h/month saved; {_money(e['annual_productivity_value'])}/yr productivity value; "
                                        f"{_money(e['annual_cash_savings'])}/yr cash savings; payback {_months(e['payback_months'])}"],
                ["Risks", "; ".join(o["risks_and_limitations"])],
                ["Human oversight", o["human_oversight"]],
                ["Timeline", f"{o['implementation_weeks']} weeks: " + ", ".join(f"{t['phase']} ({t['duration_weeks']}w)" for t in o["implementation_timeline"])],
            ] + ([["AI suggestion (not used in totals)",
                   f"cost {_money(o['ai_suggested_estimates'].get('implementation_cost'))}, hours/month "
                   f"{o['ai_suggested_estimates'].get('monthly_hours_saved')} - status {o['ai_suggested_estimates'].get('review_status')}"]]
                 if o.get("ai_suggested_estimates") else []),
                [W * 0.22, W * 0.78], st, header=False),
            Spacer(1, 4),
        ]
        el.append(KeepTogether(block))

    # 4 Financial projections
    el.append(PageBreak())
    el.append(Paragraph("4. Financial projections", st["h1"]))
    scen = SCENARIO_ORDER
    el.append(_table([["Metric", *[s.title() for s in scen]]] + [
        [label, *[_fmt(a["portfolio"][s].get(key), unit) for s in scen]] for key, label, unit in SCENARIO_METRICS
    ], [W * 0.4, W * 0.2, W * 0.2, W * 0.2], st))
    el.append(Spacer(1, 4))
    el.append(_scenario_chart(a))
    el.append(Paragraph("Per-opportunity projections (expected scenario)", st["h2"]))
    el.append(_table([["Process", "Hours/mo", "Productivity/yr", "Cash/yr", "Build cost", "Payback", "1-yr ROI"]] + [
        [o["process_name"], f"{o['scenarios']['expected']['monthly_hours_saved']:,.1f}", _money(o["scenarios"]["expected"]["annual_productivity_value"]),
         _money(o["scenarios"]["expected"]["annual_cash_savings"]), _money(o["scenarios"]["expected"]["implementation_cost"]),
         _months(o["scenarios"]["expected"]["payback_months"]), _pct(o["scenarios"]["expected"]["roi_pct"])]
        for o in a["opportunities"]], [W * 0.28, W * 0.1, W * 0.14, W * 0.12, W * 0.13, W * 0.12, W * 0.11], st))

    # 5 Risk
    g = a["governance"]
    el.append(Paragraph("5. Risk assessment", st["h1"]))
    el.append(Paragraph(escape(f"Overall governance risk: {g['overall_level']} (average {g['average_level']}/5)"), st["body"]))
    el.append(_table([["Dimension", "Level", "Rationale", "Mitigations", "Owner"]] + [
        [d["dimension"], f"{d['level']}/5 {d['level_label']}", d["rationale"], "; ".join(d["mitigations"]), d["owner"]]
        for d in g["dimensions"]], [W * 0.15, W * 0.11, W * 0.27, W * 0.32, W * 0.15], st))
    el.append(Paragraph(escape("Required controls: " + "; ".join(g["required_controls"])), st["small"]))

    # 6 Tech stack
    el.append(Paragraph("6. Recommended technology stack", st["h1"]))
    el.append(_table([["Tool / capability", "Category", "Used by", "Departments"]] + [
        [t["tool"], t["category"], f"{t['count']}: " + ", ".join(t["opportunities"]), ", ".join(t["departments"])]
        for t in a.get("tech_stack", [])], [W * 0.24, W * 0.18, W * 0.38, W * 0.2], st))

    # 7 Roadmap
    el.append(PageBreak())
    el.append(Paragraph("7. Transformation roadmap", st["h1"]))
    for ph in a["roadmap"]["phases"]:
        el.append(Paragraph(escape(ph["title"]), st["h2"]))
        if not ph["items"]:
            el.append(Paragraph("No items in this phase.", st["small"]))
            continue
        el.append(_table([["Initiative", "Weeks", "Roles", "Dependencies", "Success metrics"]] + [
            [it["name"], str(it.get("estimated_weeks", "")), ", ".join(it["responsible_roles"]), "; ".join(it["dependencies"]),
             "; ".join(it["success_metrics"])] for it in ph["items"]],
            [W * 0.23, W * 0.09, W * 0.2, W * 0.22, W * 0.26], st))

    # 8 Assumptions
    el.append(Paragraph("8. Assumptions and limitations", st["h1"]))
    for t in a.get("assumptions", []):
        el.append(Paragraph(escape("- " + t), st["body"]))
    el.append(Spacer(1, 4))
    el.append(Paragraph(escape(a["disclaimer"]), st["small"]))

    doc.build(el, onFirstPage=footer, onLaterPages=footer)
    return buf.getvalue()
