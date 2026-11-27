import httpx


def test_health_and_meta(client):
    assert client.get("/api/health").json() == {"status": "ok", "database": "ok"}
    meta = client.get("/api/meta").json()
    assert meta["mode"] == "demo" and meta["ai_enabled"] is False
    assert len(meta["departments"]) == 9


def test_create_and_fetch_assessment(client, minimal_assessment):
    r = client.post("/api/assessments", json=minimal_assessment)
    assert r.status_code == 201, r.text
    ids = r.json()
    an = client.get(f"/api/analyses/{ids['analysis_id']}").json()
    assert an["company_name"] == "Test Co"
    assert an["engine"] == "deterministic-rules-v1"
    assert an["ai_status"]["used"] is False
    assert an["is_demo"] is False
    listed = client.get("/api/assessments").json()
    assert listed[0]["id"] == ids["assessment_id"]
    assert listed[0]["latest_analysis_id"] == ids["analysis_id"]
    a = client.get(f"/api/assessments/{ids['assessment_id']}").json()
    assert a["payload"]["company_name"] == "Test Co"


def test_reanalyze_creates_new_identical_analysis(client, minimal_assessment):
    ids = client.post("/api/assessments", json=minimal_assessment).json()
    r = client.post(f"/api/assessments/{ids['assessment_id']}/analyze")
    assert r.status_code == 201
    a1 = client.get(f"/api/analyses/{ids['analysis_id']}").json()
    a2 = client.get(f"/api/analyses/{r.json()['analysis_id']}").json()
    assert a1["portfolio"] == a2["portfolio"]


def test_report_markdown(client, minimal_assessment):
    ids = client.post("/api/assessments", json=minimal_assessment).json()
    r = client.get(f"/api/analyses/{ids['analysis_id']}/report.md")
    assert r.status_code == 200
    assert r.headers["content-type"].startswith("text/markdown")
    assert "# AI Business Transformation Audit — Test Co" in r.text
    assert "## Governance & risk" in r.text


def test_delete_cascades(client, minimal_assessment):
    ids = client.post("/api/assessments", json=minimal_assessment).json()
    assert client.delete(f"/api/assessments/{ids['assessment_id']}").status_code == 204
    assert client.get(f"/api/analyses/{ids['analysis_id']}").status_code == 404


def test_not_found(client):
    assert client.get("/api/analyses/does-not-exist").status_code == 404
    assert client.get("/api/assessments/nope").status_code == 404
    assert client.post("/api/demo/scenarios/unknown/load").status_code == 404


def test_validation_error_shape(client, minimal_assessment):
    minimal_assessment["employees"] = -1
    r = client.post("/api/assessments", json=minimal_assessment)
    assert r.status_code == 422
    body = r.json()
    assert body["detail"] == "Validation failed"
    assert any("employees" in e["loc"] for e in body["errors"])


def test_malformed_json(client):
    r = client.post("/api/assessments", content=b"{not json", headers={"Content-Type": "application/json"})
    assert r.status_code == 422


def test_demo_scenarios(client):
    scenarios = client.get("/api/demo/scenarios").json()
    assert [s["key"] for s in scenarios] == ["ecommerce", "professional-services", "manufacturing"]
    assert [s["sector"] for s in scenarios] == ["E-commerce", "Professional services", "Manufacturing"]
    assert all(s["fictional"] for s in scenarios)
    for s in scenarios:
        r = client.post(f"/api/demo/scenarios/{s['key']}/load")
        assert r.status_code == 201
        an = client.get(f"/api/analyses/{r.json()['analysis_id']}").json()
        assert an["is_demo"] is True
        assert an["dashboard"]["kpis"]["total_processes_analyzed"] == s["processes"]


def test_roi_endpoint_and_missing_values(client):
    r = client.post("/api/calculate/roi", json={"monthly_volume": 1000, "minutes_per_transaction": 6, "hourly_cost": 40,
                                                 "automation_rate": 0.5, "implementation_cost": 12000, "monthly_operating_cost": 200})
    assert r.status_code == 200
    assert r.json()["expected"]["monthly_hours_saved"] == 40.0
    empty = client.post("/api/calculate/roi", json={}).json()
    assert empty["expected"]["annual_net_benefit"] == 0
    assert client.post("/api/calculate/roi", json={"hourly_cost": -1}).status_code == 422
    assert client.post("/api/calculate/roi", json={"automation_rate": 1.5}).status_code == 422


def test_approval_flow_without_webhook(client, minimal_assessment):
    ids = client.post("/api/assessments", json=minimal_assessment).json()
    req = client.post(f"/api/analyses/{ids['analysis_id']}/actions", json={"requested_by": "alice"})
    assert req.status_code == 202 and req.json()["status"] == "pending"
    aid = req.json()["id"]
    selfie = client.post(f"/api/approvals/{aid}/decision", json={"decision": "approve", "decided_by": "Alice"})
    assert selfie.status_code == 403
    ok = client.post(f"/api/approvals/{aid}/decision", json={"decision": "approve", "decided_by": "bob"})
    assert ok.status_code == 200
    assert ok.json()["status"] == "approved"
    assert ok.json()["outcome"]["dispatched"] is False
    again = client.post(f"/api/approvals/{aid}/decision", json={"decision": "reject", "decided_by": "carol"})
    assert again.status_code == 409
    assert client.get("/api/approvals?status=approved").json()[0]["id"] == aid


def test_rejection(client, minimal_assessment):
    ids = client.post("/api/assessments", json=minimal_assessment).json()
    aid = client.post(f"/api/analyses/{ids['analysis_id']}/actions", json={"requested_by": "alice"}).json()["id"]
    r = client.post(f"/api/approvals/{aid}/decision", json={"decision": "reject", "decided_by": "bob", "note": "not now"})
    assert r.json()["status"] == "rejected"


def test_approval_dispatches_to_n8n_when_configured(client, minimal_assessment, monkeypatch):
    from app.config import get_settings
    from app.routers import workflow

    sent = {}

    def fake_post(url, json, timeout):
        sent["url"], sent["json"] = url, json
        return httpx.Response(200, request=httpx.Request("POST", url))

    settings = get_settings().model_copy(update={"n8n_webhook_url": "http://n8n.local/webhook/roadmap"})
    client.app.dependency_overrides[get_settings] = lambda: settings
    monkeypatch.setattr(workflow.httpx, "post", fake_post)
    ids = client.post("/api/assessments", json=minimal_assessment).json()
    aid = client.post(f"/api/analyses/{ids['analysis_id']}/actions", json={"requested_by": "alice"}).json()["id"]
    assert sent == {}  # nothing is sent before approval
    r = client.post(f"/api/approvals/{aid}/decision", json={"decision": "approve", "decided_by": "bob"})
    assert r.json()["status"] == "dispatched"
    assert sent["url"].endswith("/webhook/roadmap")
    assert sent["json"]["company_name"] == "Test Co"
    client.app.dependency_overrides.clear()


def test_webhook_failure_is_recorded(client, minimal_assessment, monkeypatch):
    from app.config import get_settings
    from app.routers import workflow

    def boom(*a, **k):
        raise httpx.ConnectError("down")

    settings = get_settings().model_copy(update={"n8n_webhook_url": "http://n8n.local/webhook/roadmap"})
    client.app.dependency_overrides[get_settings] = lambda: settings
    monkeypatch.setattr(workflow.httpx, "post", boom)
    ids = client.post("/api/assessments", json=minimal_assessment).json()
    aid = client.post(f"/api/analyses/{ids['analysis_id']}/actions", json={"requested_by": "alice"}).json()["id"]
    r = client.post(f"/api/approvals/{aid}/decision", json={"decision": "approve", "decided_by": "bob"})
    assert r.json()["status"] == "failed"
    client.app.dependency_overrides.clear()


def test_ai_estimate_review_requires_suggestions(client, minimal_assessment):
    ids = client.post("/api/assessments", json=minimal_assessment).json()
    r = client.post(f"/api/analyses/{ids['analysis_id']}/ai-estimates/opp-1/review", json={"decision": "accept", "reviewer": "bob"})
    assert r.status_code == 409
    r = client.post(f"/api/analyses/{ids['analysis_id']}/ai-estimates/opp-99/review", json={"decision": "accept", "reviewer": "bob"})
    assert r.status_code == 404


def test_dataset_matches_scenario_volumes():
    """monthly_volume in each scenario equals the 12-month average of its synthetic dataset."""
    import csv
    import json

    from conftest import ROOT, SCENARIO_FILES

    for fname in SCENARIO_FILES:
        sc = json.loads((ROOT / "sample-data" / fname).read_text())
        assert sc["_fictional"] is True
        key = sc["_dataset"].split("/")[1].split("_monthly")[0]
        with open(ROOT / "sample-data" / "datasets" / f"{key}_monthly_volumes.csv") as f:
            rows = {r["process"]: r for r in csv.DictReader(f)}
        for p in sc["processes"]:
            months = [float(v) for k, v in rows[p["name"]].items() if k[:4].isdigit()]
            assert len(months) == 12
            assert round(sum(months) / 12) == p["monthly_volume"]


def test_simulated_ai_suggestions_and_review(client):
    r = client.post("/api/demo/scenarios/ecommerce/load?simulate_ai=true")
    assert r.status_code == 201
    aid = r.json()["analysis_id"]
    an = client.get(f"/api/analyses/{aid}").json()
    assert "SIMULATED" in an["engine_label"]
    assert an["ai_status"]["simulated"] is True
    o = an["opportunities"][0]
    est = o["ai_suggested_estimates"]
    assert est["review_status"] == "pending_review" and est["simulated"] is True
    assert est["implementation_cost"] != o["estimated_implementation_cost"]
    portfolio_before = an["portfolio"]
    rv = client.post(f"/api/analyses/{aid}/ai-estimates/{o['id']}/review", json={"decision": "accept", "reviewer": "cfo@example.com"})
    assert rv.status_code == 200 and rv.json()["status"] == "accepted"
    again = client.post(f"/api/analyses/{aid}/ai-estimates/{o['id']}/review", json={"decision": "reject", "reviewer": "x@example.com"})
    assert again.status_code == 409
    second = an["opportunities"][1]["id"]
    assert client.post(f"/api/analyses/{aid}/ai-estimates/{second}/review", json={"decision": "reject", "reviewer": "cfo@example.com"}).json()["status"] == "rejected"
    after = client.get(f"/api/analyses/{aid}").json()
    assert after["portfolio"] == portfolio_before  # deterministic figures untouched
    assert after["opportunities"][0]["ai_suggested_estimates"]["reviewed_by"] == "cfo@example.com"


def test_simulated_ai_forbidden_in_production(client, minimal_assessment):
    from app.config import get_settings

    prod = get_settings().model_copy(update={"app_mode": "production"})
    client.app.dependency_overrides[get_settings] = lambda: prod
    from app.security import require_api_key

    client.app.dependency_overrides[require_api_key] = lambda: "test"
    r = client.post("/api/assessments?simulate_ai=true", json=minimal_assessment)
    assert r.status_code == 403
    client.app.dependency_overrides.clear()


def test_email_action_requires_recipient_and_never_sends(client, minimal_assessment, monkeypatch):
    from app.routers import workflow

    def fail(*a, **k):
        raise AssertionError("must not send anything")

    monkeypatch.setattr(workflow.httpx, "post", fail)
    ids = client.post("/api/assessments", json=minimal_assessment).json()
    url = f"/api/analyses/{ids['analysis_id']}/actions"
    assert client.post(url, json={"action": "send_email_report", "requested_by": "alice"}).status_code == 422
    assert client.post(url, json={"action": "send_email_report", "requested_by": "alice", "recipient": "not-an-email"}).status_code == 422
    req = client.post(url, json={"action": "send_email_report", "requested_by": "alice", "recipient": "cfo@example.com"}).json()
    assert client.get(f"/api/approvals/{req['id']}").json()["status"] == "pending"
    d = client.post(f"/api/approvals/{req['id']}/decision", json={"decision": "approve", "decided_by": "bob"}).json()
    assert d["status"] == "approved" and d["outcome"]["dispatched"] is False
    assert client.get(f"/api/approvals/{req['id']}").json()["recipient"] == "cfo@example.com"
    assert client.get("/api/approvals/nope").status_code == 404


def test_meta_config_status_never_reveals_secrets(client):
    from app.config import get_settings
    from pydantic import SecretStr

    st = get_settings().model_copy(update={"ai_provider": "openai-compatible", "ai_api_key": SecretStr("sk-test-SECRET-123456"),
                                           "ai_base_url": "https://user:pw@llm.example.com/v1", "n8n_webhook_url": "http://n8n:5678/webhook/x"})
    client.app.dependency_overrides[get_settings] = lambda: st
    r = client.get("/api/meta")
    client.app.dependency_overrides.clear()
    body = r.text
    assert "SECRET" not in body and "pw@" not in body and "user:" not in body
    cfg = r.json()["config"]
    assert cfg["ai_api_key_present"] is True and cfg["admin_api_key_present"] is False
    assert cfg["ai_base_url_host"] == "llm.example.com" and cfg["n8n_webhook_host"] == "n8n"
    assert cfg["simulated_ai_available"] is True
