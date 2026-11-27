# n8n workflows

Five importable n8n workflows (n8n 1.x JSON export format). All are imported **inactive**; a
person activates them after configuring credentials. None of them contains a secret, host
name or credential ID — every API call uses `$env.AUDITOR_API_URL` and a credential you create.

| File | Trigger | What it does |
|---|---|---|
| `01-business-assessment-submission.json` | Webhook `POST /webhook/auditor-assessment` | Forwards an assessment JSON (same schema as `POST /api/assessments`) to the API; returns `assessment_id` + `analysis_id`, or 422 with the validation detail. |
| `02-ai-analysis-request.json` | Webhook `POST /webhook/auditor-analyze` `{assessment_id}` | Re-runs analysis (`POST /api/assessments/{id}/analyze`), fetches it and returns readiness, expected net benefit, engine label and how many AI estimates are **pending review**. |
| `03-executive-report-generation.json` | Webhook `POST /webhook/auditor-report` | Target of the app's `N8N_WEBHOOK_URL`. The app calls it **only after a second person approves** `send_roadmap_to_n8n` on the Reports page. Checks `source`, downloads the PDF (`GET /api/analyses/{id}/report.pdf`) and returns PDF/CSV links. Replace the *Store report* node with Drive/S3/SharePoint. |
| `04-email-notification.json` | Webhook `POST /webhook/auditor-email` `{analysis_id, recipient, requested_by}` | **Never sends automatically.** Creates a `send_email_report` approval request, responds `202` with `approval_id` + `resume_url`, then pauses at a *Wait* node (max 72 h). After resuming it re-reads `GET /api/approvals/{id}` and sends only if `status == approved`, `action == send_email_report` and approver ≠ requester. Otherwise (rejected, still pending, timed out) nothing is sent. |
| `05-human-approval.json` | n8n Form | Reviewer enters approval ID, approve/reject, name, note and (optionally) the resume URL from workflow 4. Records the decision through `POST /api/approvals/{id}/decision` (the API enforces approver ≠ requester and writes an audit event), then resumes workflow 4 if a URL was given. |

The same approve/reject decision can also be made in the app (**Reports → Approval queue**).
Because workflow 4 re-checks the API after resuming, calling the resume URL without an approval
recorded in the Auditor sends nothing.

## Configuration

### Environment variables (n8n container / process)

| Variable | Example | Used by |
|---|---|---|
| `AUDITOR_API_URL` | `http://backend:8000` (compose network) or `http://localhost:8000` | all |
| `AUDITOR_EMAIL_FROM` | `audits@yourcompany.example` | 4 |
| `N8N_BLOCK_ENV_ACCESS_IN_NODE` | `false` (so expressions can read `$env`) | all |

`docker-compose.yml` (profile `automation`) already passes `AUDITOR_API_URL=http://backend:8000`
and mounts this folder read-only at `/workflows`.

### Credentials (create in n8n → *Credentials*)

1. **Header Auth** named `Auditor API key (X-API-Key)` — Name `X-API-Key`, Value = the backend's
   `ADMIN_API_KEY`. Required in `APP_MODE=production`; harmless in demo mode.
2. **SMTP** named `SMTP account` — host/port/user/password of your mail server (workflow 4 only).

After import, open each HTTP Request / Send Email node and pick the credential (the JSON contains
the placeholder IDs `REPLACE_WITH_API_KEY_CREDENTIAL_ID` and `REPLACE_WITH_SMTP_CREDENTIAL_ID`).

### Backend settings

- `N8N_WEBHOOK_URL` = production URL of workflow 3, e.g. `http://n8n:5678/webhook/auditor-report`.
  Restart the backend after changing it. If unset, approvals are recorded and nothing is dispatched.

## Integration steps

1. `docker compose --profile automation up` (n8n on http://localhost:5678), or run n8n yourself.
2. *Workflows → Import from file* → import the five JSON files (or `n8n import:workflow --separate --input=workflows/`).
3. Create the two credentials above and select them in the nodes.
4. Activate workflows 1, 2, 3 and 5 (activate 4 when SMTP is configured).
5. Set `N8N_WEBHOOK_URL` on the backend to workflow 3's production webhook URL.
6. Try it: `curl -X POST $N8N/webhook/auditor-email -H 'Content-Type: application/json' -d '{"analysis_id":"<id>","recipient":"cfo@example.com","requested_by":"analyst"}'`
   → `202 pending_human_approval`. Approve as a *different* person in the app or the form
   (workflow 5) → the email is sent with the PDF attached. Reject → nothing is sent.

## Validation

- `tests/backend/test_workflows.py` (pytest, runs in CI) checks: exactly five files; valid JSON;
  unique node names/IDs; every connection points to an existing node; one trigger per workflow and
  every node reachable from it; no secrets or hard-coded hosts; in workflow 4 the Send Email node is
  unreachable if either the Wait node or the approval IF node is removed, and only on the IF's
  TRUE branch whose conditions are `approved` + `send_email_report` + approver ≠ requester.
- Live check against a real n8n (`live-check/run.sh`): imports the five files with the n8n CLI,
  activates them, starts n8n with a local SMTP sink (`live-check/smtp_sink.py`, nothing leaves the
  machine) and drives every workflow against a running backend in demo mode: valid/invalid
  submission, analysis request, report from the app vs. unknown source, email request, resume
  without approval, self-approval through the form, second-person approval, rejection.
  Result on 2026-11-26 with n8n 1.123.102: **16 passed, 0 failed** — exactly one email was sent
  (with the PDF attached), and only after a second person approved. See [BENCHMARKS.md](../BENCHMARKS.md).

  ```bash
  N8N_BIN=/path/to/n8n SMTP_PY=/path/to/python-with-aiosmtpd workflows/live-check/run.sh
  ```
- Not covered by CI: the live check needs n8n installed (~1 GB), so it is run manually.
- Not verified: delivery through a real mail provider; the `docker compose` n8n image (1.80.0)
  — the live check used n8n 1.123.102 from npm.
