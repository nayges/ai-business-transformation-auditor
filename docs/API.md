# API Reference

Base URL (local): `http://localhost:8000`. Interactive OpenAPI UI at `/docs`, schema at `/openapi.json`.

**Authentication:** none in `APP_MODE=demo`. In `APP_MODE=production` send `X-API-Key: <ADMIN_API_KEY>`
on every `/api` route except `/api/health` and `/api/meta`.

**Errors:** `401` invalid/missing key · `404` not found · `409` state conflict · `403` segregation-of-duties
violation · `413` body > 512 KB · `422` validation (structured, see below) · `429` rate limit (`Retry-After`)
· `500`/`503` generic messages, no internals.

```json
{
  "detail": "Validation failed",
  "errors": [
    { "loc": ["body", "employees"], "msg": "Input should be greater than or equal to 1", "type": "greater_than_equal" }
  ]
}
```

## System

### `GET /api/health`
`{"status": "ok", "database": "ok"}`

### `GET /api/meta`
Mode, whether AI is enabled, engine name, whether n8n is configured, the enums the UI uses
(departments, process categories, revenue ranges, compliance options), and a `config` object for the Settings
page: `ai_provider`, `ai_base_url_host` (host only), `ai_model_configured`, `ai_api_key_present`,
`admin_api_key_present`, `auth_required`, `simulated_ai_available`, `n8n_webhook_host`,
`rate_limit_per_minute`, `max_request_bytes`. Key values are never returned, only whether they are set.

## Assessments

### `POST /api/assessments` → `201`

```json
{
  "company_name": "Example Co (fictional)",
  "industry": "Manufacturing",
  "employees": 250,
  "revenue_range": "10m_50m",
  "departments": ["finance", "operations"],
  "existing_systems": ["SAP", "Excel"],
  "default_hourly_cost": 45,
  "bottlenecks": ["Invoices keyed manually"],
  "technology_readiness": 3,
  "data_availability": 3,
  "compliance_requirements": ["SOX"],
  "handles_personal_data": false,
  "cash_realization_pct": 25,
  "processes": [
    {
      "name": "Supplier invoice entry",
      "department": "finance",
      "category": "document_processing",
      "description": "AP clerks key PDF invoices into SAP",
      "monthly_volume": 1500,
      "avg_minutes_per_transaction": 7,
      "hourly_cost": 40,
      "error_rate_pct": 3,
      "systems_involved": ["SAP", "Outlook"]
    }
  ]
}
```

Response: `{"assessment_id": "…", "analysis_id": "…", "is_demo": false}`

Field rules: `employees` 1–5,000,000 · `default_hourly_cost` > 0 · readiness/data 1–5 · 1–50 processes ·
volumes, minutes and costs ≥ 0 · `error_rate_pct` 0–100 · unknown fields rejected.
`departments`: `sales, marketing, customer_service, finance, human_resources, operations, it, procurement, executive`.
`category`: `data_entry, document_processing, customer_inquiry, reporting, approval_workflow, scheduling,
reconciliation, communication, lead_management, content_creation, it_support, onboarding`.
`revenue_range`: `under_1m, 1m_10m, 10m_50m, 50m_250m, 250m_1b, over_1b`.

### `GET /api/assessments?limit=50`
List with `latest_analysis_id`, `processes`, `annual_net_benefit`, `readiness`.

### `GET /api/assessments/{id}` · `DELETE /api/assessments/{id}` (`204`, cascades)

### `POST /api/assessments/{id}/analyze` → `201`
Re-runs the engine and stores a new analysis snapshot.

## Analyses

### `GET /api/analyses/{id}`
Top-level keys: `engine`, `engine_label`, `company_name`, `industry`, `is_demo`, `readiness`,
`opportunities[]`, `portfolio{conservative,expected,optimistic}`, `roadmap.phases[]`, `governance`,
`dashboard{kpis, department_potential, risk_distribution, priority_matrix, before_after, scenario_comparison}`,
`ai_status`, `disclaimer`.

Each opportunity includes: `problem_description`, `recommended_solution`, `recommended_tools`,
`implementation_complexity`, `estimated_implementation_cost`, `estimated_monthly_operating_cost`,
`estimated_time_savings_hours_per_month`, `expected_annual_productivity_value`, `expected_annual_cash_savings`,
`scenarios`, `risks_and_limitations`, `risk_level`, `human_oversight`, `priority_score`, `quadrant`,
`implementation_weeks`, `implementation_timeline`, `financially_justified`, `estimate_source`
and, if AI is enabled, `ai_narrative` / `ai_suggested_estimates`.

### `GET /api/analyses/{id}/report.pdf` · `report.csv` · `report.md`
Executive report as an attachment (`Content-Disposition: attachment; filename="ai-audit-<company>-<id8>.<ext>"`).

- **PDF** (`application/pdf`): eight numbered sections — executive summary, business assessment, automation
  opportunities, financial projections (scenario table + chart + per-opportunity table), risk assessment,
  recommended technology stack, transformation roadmap, assumptions and limitations — with a fictional-data
  banner for demo analyses.
- **CSV** (`text/csv; charset=utf-8`, UTF-8 BOM): long format with columns `section,subject,field,value`, one row
  per value, same eight sections. Text cells starting with `= + - @` are prefixed with `'` (formula injection).
- **Markdown** (`text/markdown`).

AI-suggested estimates appear in the reports as "not used in totals" with their review status.

### `POST /api/analyses/{id}/ai-estimates/{opp_id}/review`
`{"decision": "accept" | "reject", "reviewer": "name"}` → `{"status": "accepted" | "rejected"}`.
Stores `reviewed_by` and `reviewed_at` and writes an audit event. `409` if the opportunity has no AI suggestions
or they were already reviewed. Deterministic figures are never modified.

### `?simulate_ai=true` (demo mode only)
Accepted by `POST /api/assessments`, `POST /api/assessments/{id}/analyze` and `POST /api/demo/scenarios/{key}/load`.
Adds clearly labelled *simulated* AI narrative and AI-suggested estimates (`simulated: true`, `pending_review`)
without calling any model, so the review UI can be demonstrated. `403` in production mode.

## ROI calculator

### `POST /api/calculate/roi`
All fields optional (missing = 0), negatives rejected, `automation_rate` 0–1.

```json
{"monthly_volume": 1000, "minutes_per_transaction": 6, "hourly_cost": 40,
 "automation_rate": 0.6, "implementation_cost": 15000, "monthly_operating_cost": 300}
```

Response (`expected` shown; `conservative` and `optimistic` have the same shape). Real output:

```json
{
  "scenario": "expected",
  "current_monthly_hours": 100.0,
  "monthly_hours_saved": 48.0,
  "annual_hours_released": 576.0,
  "monthly_productivity_value": 1920.0,
  "annual_productivity_value": 23040.0,
  "annual_cash_savings": 5760.0,
  "implementation_cost": 15000.0,
  "monthly_operating_cost": 300.0,
  "annual_operating_cost": 3600.0,
  "annual_net_benefit": 19440.0,
  "annual_net_cash_benefit": 2160.0,
  "first_year_net": 4440.0,
  "payback_months": 9.26,
  "roi_pct": 29.6,
  "three_year_roi_pct": 288.8
}
```

## Demo

### `GET /api/demo/scenarios`
`[{"key": "ecommerce", "sector": "E-commerce", "company_name": "BrightCart Home Goods (fictional)", "employees": 95,
"processes": 6, "dataset": "datasets/ecommerce_monthly_volumes.csv (…)", "fictional": true, …}, …]`

### `POST /api/demo/scenarios/{key}/load` → `201`
Keys: `ecommerce`, `professional-services`, `manufacturing`.

## Approvals (human-in-the-loop)

### `POST /api/analyses/{id}/actions` → `202`
`{"action": "send_roadmap_to_n8n", "requested_by": "alice@example.com"}` or
`{"action": "send_email_report", "requested_by": "alice@example.com", "recipient": "cfo@example.com"}`
(`recipient` required and validated for email) → pending approval request. Nothing is sent at this point.

### `GET /api/approvals/{id}`
Single approval request (`status`, `action`, `requested_by`, `decided_by`, `recipient`, `outcome`). n8n
workflow 4 calls this after resuming and sends the email only if it is `approved` by a different person.

### `GET /api/approvals?status=pending`

### `POST /api/approvals/{id}/decision`
`{"decision": "approve" | "reject", "decided_by": "bob@example.com", "note": "optional"}`

- `403` if `decided_by` equals `requested_by` (case-insensitive)
- `409` if already decided
- On approve (`send_roadmap_to_n8n`): if `N8N_WEBHOOK_URL` is set, the roadmap payload is POSTed → status
  `dispatched` or `failed`; otherwise status `approved` with `outcome.reason` explaining no webhook is configured.
- On approve (`send_email_report`): status `approved`; the app sends nothing itself
  (`outcome.dispatched: false`). The n8n email workflow re-checks the approval and sends.
