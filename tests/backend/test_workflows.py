"""Static validation of the n8n workflow exports in workflows/ (importability + human-approval invariants)."""
import json
import re
from collections import deque

import pytest

from conftest import ROOT

WF_DIR = ROOT / "workflows"
EXPECTED = [
    "01-business-assessment-submission.json",
    "02-ai-analysis-request.json",
    "03-executive-report-generation.json",
    "04-email-notification.json",
    "05-human-approval.json",
]
TRIGGERS = {"n8n-nodes-base.webhook", "n8n-nodes-base.formTrigger"}


def _load(name):
    return json.loads((WF_DIR / name).read_text())


def _graph(wf):
    g = {}
    for src, outs in wf["connections"].items():
        g[src] = [[c["node"] for c in branch] for branch in outs["main"]]
    return g


def _reachable(g, start, blocked=()):
    seen, q = {start}, deque([start])
    while q:
        n = q.popleft()
        for branch in g.get(n, []):
            for d in branch:
                if d not in seen and d not in blocked:
                    seen.add(d)
                    q.append(d)
    return seen


def test_exactly_five_workflows():
    assert sorted(p.name for p in WF_DIR.glob("*.json")) == EXPECTED


@pytest.mark.parametrize("name", EXPECTED)
def test_workflow_is_importable_shape(name):
    wf = _load(name)
    assert wf["name"].startswith("Auditor ")
    assert wf["active"] is False  # imported inactive; a human activates it
    names = [n["name"] for n in wf["nodes"]]
    assert len(names) == len(set(names)), "node names must be unique (connections key by name)"
    ids = [n["id"] for n in wf["nodes"]]
    assert len(ids) == len(set(ids))
    for n in wf["nodes"]:
        assert n["type"].startswith("n8n-nodes-base.")
        assert isinstance(n["typeVersion"], (int, float))
        assert len(n["position"]) == 2
    for src, outs in wf["connections"].items():
        assert src in names
        for branch in outs["main"]:
            for c in branch:
                assert c["node"] in names and c["type"] == "main"
    triggers = [n for n in wf["nodes"] if n["type"] in TRIGGERS]
    assert len(triggers) == 1
    g = _graph(wf)
    functional = {n["name"] for n in wf["nodes"] if n["type"] != "n8n-nodes-base.stickyNote"}
    assert _reachable(g, triggers[0]["name"]) == functional, "every node must be reachable from the trigger"


@pytest.mark.parametrize("name", EXPECTED)
def test_no_secrets_or_hardcoded_hosts(name):
    raw = (WF_DIR / name).read_text()
    assert not re.search(r"(sk-[A-Za-z0-9]{10,}|password\"\s*:|apiKey\"\s*:\s*\"[^\"]+)", raw)
    for n in _load(name)["nodes"]:
        if n["type"] == "n8n-nodes-base.httpRequest" and "Resume" not in n["name"]:
            assert n["parameters"]["url"].startswith("={{ $env.AUDITOR_API_URL }}/api/")
            assert n["credentials"]["httpHeaderAuth"]["id"] == "REPLACE_WITH_API_KEY_CREDENTIAL_ID"


def test_email_never_sends_without_human_approval():
    wf = _load("04-email-notification.json")
    g = _graph(wf)
    nodes = {n["name"]: n for n in wf["nodes"]}
    send = [n for n, v in nodes.items() if v["type"] == "n8n-nodes-base.emailSend"]
    assert len(send) == 1
    wait = [n for n, v in nodes.items() if v["type"] == "n8n-nodes-base.wait"]
    gate = "Approved by a second person?"
    trigger = "Email request webhook"
    # removing the Wait node or the approval IF disconnects the email node from the trigger
    assert send[0] in _reachable(g, trigger)
    assert send[0] not in _reachable(g, trigger, blocked=wait)
    assert send[0] not in _reachable(g, trigger, blocked=[gate])
    # the email can only be reached from the TRUE branch of the gate
    true_branch, false_branch = g[gate]
    assert send[0] not in _reachable({**g, gate: [false_branch]}, gate)
    assert send[0] in _reachable({**g, gate: [true_branch]}, gate)
    conds = nodes[gate]["parameters"]["conditions"]
    assert conds["combinator"] == "and"
    checks = {(c["leftValue"], c["rightValue"], c["operator"]["operation"]) for c in conds["conditions"]}
    assert ("={{ $json.body.status }}", "approved", "equals") in checks
    assert ("={{ $json.body.action }}", "send_email_report", "equals") in checks
    assert ("={{ $json.body.decided_by }}", "={{ $json.body.requested_by }}", "notEquals") in checks
    # the gate re-reads the approval from the API after the wait (resume URL alone is not enough)
    recheck = nodes["Re-check approval in Auditor"]
    assert recheck["parameters"]["method"] == "GET" and "/api/approvals/" in recheck["parameters"]["url"]
    w = nodes[wait[0]]["parameters"]
    assert w["resume"] == "webhook" and w["limitWaitTime"] is True
    create = nodes["Create approval request"]["parameters"]
    assert "send_email_report" in create["jsonBody"]


def test_human_approval_form_posts_decision_to_api():
    wf = _load("05-human-approval.json")
    nodes = {n["name"]: n for n in wf["nodes"]}
    form = nodes["Approval form"]
    labels = [f["fieldLabel"] for f in form["parameters"]["formFields"]["values"]]
    assert labels[:3] == ["Approval ID", "Decision", "Approver"]
    rec = nodes["Record decision (Auditor API)"]["parameters"]
    assert rec["method"] == "POST" and rec["url"].endswith("/decision")
    assert "decided_by" in rec["jsonBody"]


def test_report_workflow_matches_app_dispatch_payload():
    """Workflow 3 is the target of N8N_WEBHOOK_URL; it validates the `source` field the app sends."""
    from app.routers.workflow import _payload

    class A:
        id = "x"
        result = {"company_name": "c", "is_demo": True, "dashboard": {"kpis": {}}, "roadmap": {"phases": []}}

    payload = _payload(A())
    wf = _load("03-executive-report-generation.json")
    gate = next(n for n in wf["nodes"] if n["type"] == "n8n-nodes-base.if")
    expected = {c["rightValue"] for c in gate["parameters"]["conditions"]["conditions"]}
    assert payload["source"] in expected
    assert "analysis_id" in payload
