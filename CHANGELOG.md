# Changelog

All notable changes to this project are documented here. Format based on
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [1.1.0] - 2026-11-26

### Added
- PDF (reportlab) and CSV executive reports: `GET /api/analyses/{id}/report.pdf` and `report.csv`, both with
  eight sections (executive summary, business assessment, opportunities, financial projections, risk
  assessment, recommended technology stack, roadmap, assumptions & limitations). CSV cells are protected
  against formula injection.
- Analysis results now include `assessment_summary`, `tech_stack` and `assumptions`.
- Five n8n workflows: business assessment submission, AI analysis request, executive report generation,
  email notification (waits for human approval and re-checks it; never sends automatically) and a human
  approval form. `workflows/live-check/run.sh` imports and exercises them in a real n8n.
- `send_email_report` action with `recipient`; `GET /api/approvals/{id}`.
- Demo-only simulated AI provider (`?simulate_ai=true`, 403 in production) so AI-suggested estimates and
  their review can be shown without an API key.
- `/api/meta` configuration status for the Settings page (key presence only, never values).
- New UI: sidebar with eight pages (Overview, Business Assessment, Automation Opportunities, ROI
  Calculator, Transformation Roadmap, Risk Assessment, Reports, Settings), persisted light/dark theme,
  responsive mobile layout, loading/error/empty states, approve/reject UI for AI-suggested estimates.
- Tests: 113 pytest tests (99% backend line coverage), 13 Playwright e2e tests.

### Changed
- Demo scenarios replaced with three fictional companies (e-commerce, professional services,
  manufacturing) generated from synthetic 12-month datasets (`demo/generate_synthetic_data.py`).
- Reviewing an AI estimate that was already reviewed now returns 409.
- Playwright starts the backend with a higher per-client rate limit (the whole suite runs from one IP).

### Removed
- `workflows/roadmap-approval-notification.json` (superseded by workflow 3).
- Separate Assessments, Approvals and Methodology pages (now inside Business Assessment, Reports and ROI Calculator).

### Upgrade note
- New column `approval_requests.recipient`. Existing databases:
  `ALTER TABLE approval_requests ADD COLUMN recipient varchar(254);`

## [1.0.0] - 2026-11-26

### Added
- FastAPI backend with PostgreSQL persistence (assessments, analyses, approval requests, audit events).
- Deterministic recommendation engine: 12 process categories across 9 departments, priority scoring,
  quadrants, phased timelines, readiness score.
- Deterministic ROI calculator with conservative/expected/optimistic scenarios, separating productivity
  value from cash savings; safe handling of zero/negative/missing values.
- Roadmap generator (quick wins → long term) and nine-dimension AI governance assessment.
- Optional OpenAI-compatible AI enrichment with JSON-schema structured output, Pydantic validation,
  prompt-injection screening and quarantine of AI-suggested numbers.
- Human approval gate with segregation of duties for n8n webhook dispatch; n8n workflow export.
- React/TypeScript/Tailwind frontend: overview with three fictional demo scenarios, 5-step assessment
  wizard, executive dashboard (Recharts), opportunities, ROI scenarios, roadmap, governance, report,
  ROI calculator, approvals, methodology.
- Security: API-key auth in production mode, rate limiting, body-size limit, security headers, CORS
  allow-list, sanitisation, generic error responses.
- Tests: 88 pytest tests (97% backend line coverage), 6 Playwright e2e tests, screenshot capture.
- Docker/Compose files, GitHub Actions CI (tests, lint/build, e2e, gitleaks).
- Documentation: README, architecture, ROI methodology, case study, benchmarks, security, portfolio material.
