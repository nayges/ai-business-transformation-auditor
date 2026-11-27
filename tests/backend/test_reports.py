import csv
import io

from pypdf import PdfReader

from app.services.exports import SECTIONS


def _demo(client, key="manufacturing", **params):
    q = "?simulate_ai=true" if params.get("simulate_ai") else ""
    return client.post(f"/api/demo/scenarios/{key}/load{q}").json()["analysis_id"]


def test_pdf_report_contains_all_sections(client):
    aid = _demo(client)
    r = client.get(f"/api/analyses/{aid}/report.pdf")
    assert r.status_code == 200
    assert r.headers["content-type"] == "application/pdf"
    assert "attachment" in r.headers["content-disposition"] and ".pdf" in r.headers["content-disposition"]
    assert r.content[:5] == b"%PDF-"
    reader = PdfReader(io.BytesIO(r.content))
    assert len(reader.pages) >= 4
    text = " ".join(" ".join(p.extract_text().split()) for p in reader.pages)
    for i, s in enumerate(SECTIONS, 1):
        assert f"{i}. {s}" in text, s
    assert "Ridgeline Precision Components (fictional)" in text
    assert "FICTIONAL DEMONSTRATION DATA" in text
    an = client.get(f"/api/analyses/{aid}").json()
    payback = an["dashboard"]["kpis"]["payback_months"]
    assert f"{payback:.1f} months" in text  # same deterministic number as the dashboard


def test_csv_report_contains_all_sections_and_matches_analysis(client):
    aid = _demo(client)
    r = client.get(f"/api/analyses/{aid}/report.csv")
    assert r.status_code == 200
    assert r.headers["content-type"].startswith("text/csv")
    assert ".csv" in r.headers["content-disposition"]
    rows = list(csv.DictReader(io.StringIO(r.text.lstrip("\ufeff"))))
    assert set(rows[0].keys()) == {"section", "subject", "field", "value"}
    assert [s for s in SECTIONS] == list(dict.fromkeys(row["section"] for row in rows))
    an = client.get(f"/api/analyses/{aid}").json()
    exp = an["portfolio"]["expected"]
    cell = next(x for x in rows if x["subject"] == "Portfolio - expected" and x["field"].startswith("Annual productivity value"))
    assert float(cell["value"]) == exp["annual_productivity_value"]
    assert sum(1 for x in rows if x["section"] == "Automation opportunities" and x["field"] == "priority_score") == len(an["opportunities"])
    assert any(x["section"] == "Recommended technology stack" for x in rows)


def test_reports_include_ai_suggestions_as_not_used(client):
    aid = _demo(client, "ecommerce", simulate_ai=True)
    rows = list(csv.DictReader(io.StringIO(client.get(f"/api/analyses/{aid}/report.csv").text.lstrip("\ufeff"))))
    assert any("not used in totals" in x["field"] for x in rows)
    text = " ".join(p.extract_text() for p in PdfReader(io.BytesIO(client.get(f"/api/analyses/{aid}/report.pdf").content)).pages)
    assert "not used in totals" in " ".join(text.split())


def test_reports_for_custom_assessment_and_csv_injection_safe(client, minimal_assessment):
    minimal_assessment["company_name"] = "=HYPERLINK(evil) Co"
    aid = client.post("/api/assessments", json=minimal_assessment).json()["analysis_id"]
    assert client.get(f"/api/analyses/{aid}/report.pdf").status_code == 200
    body = client.get(f"/api/analyses/{aid}/report.csv").text
    assert "Customer-provided inputs" in body
    for row in csv.reader(io.StringIO(body.lstrip("\ufeff"))):
        for cell in row:
            try:
                float(cell)
                continue  # numeric values (including negatives) are not formulas
            except ValueError:
                pass
            assert not cell.startswith(("=", "+", "-", "@")), cell


def test_reports_404(client):
    assert client.get("/api/analyses/nope/report.pdf").status_code == 404
    assert client.get("/api/analyses/nope/report.csv").status_code == 404
