# AI Business Transformation Auditor

[![CI](https://github.com/nayges/ai-business-transformation-auditor/actions/workflows/ci.yml/badge.svg)](https://github.com/nayges/ai-business-transformation-auditor/actions/workflows/ci.yml)
![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)

An auditing platform that helps organisations find automation opportunities, estimate their financial
impact with **transparent, deterministic ROI calculations**, plan a phased AI roadmap, and assess AI
governance risk. Consequential actions, such as emailing a report or sending a roadmap to an n8n workflow,
wait for **human approval**. Executive reports download as **PDF and CSV**.

> **Demo mode works without any AI API key.** A clearly labelled deterministic rule-based engine produces
> all recommendations. The three demo companies (e-commerce, professional services, manufacturing) are
> **fictional**, built from synthetic datasets, and every figure in the app is a **calculated estimate**,
> not a measured business outcome.

![Executive overview](screenshots/01-overview-dashboard.png)

---

## Contents

- [Business problem](#business-problem)
- [Proposed solution](#proposed-solution)
- [Key features](#key-features)
- [Application pages](#application-pages)
- [Screenshots](#screenshots)
- [Technology stack](#technology-stack)
- [Architecture](#architecture)
- [Installation](#installation)
- [Docker setup](#docker-setup)
- [Environment configuration](#environment-configuration)
- [API documentation](#api-documentation)
- [Demo instructions](#demo-instructions)
- [Testing](#testing)
- [Financial calculation methodology](#financial-calculation-methodology)
- [Security considerations](#security-considerations)
- [Known limitations](#known-limitations)
- [Roadmap](#future-development-roadmap)
- [Documentation index](#documentation-index)

## Business problem

Most mid-sized organisations know AI and automation could help them, but they struggle to answer basic questions:

- *Which* processes are worth automating first, and in which departments?
- How much time and money could each one realistically release, and what will it cost to build and run?
- Is the business ready in terms of systems, data and skills? Which risks around privacy, hallucination, compliance and vendor lock-in need controls?
- How do you keep AI-generated "estimates" from turning into unchallenged financial claims?

Vendor pitches often answer these with optimistic, opaque numbers. Capacity freed up is presented as cash saved, and nobody owns the risks.

## Proposed solution

A structured audit workflow:

1. **Business assessment**: a multi-step form captures the company profile, departments, systems, manual processes (volumes, handling times, hourly costs, error rates), bottlenecks, technology readiness, data availability and compliance scope.
2. **Opportunity engine**: each process is matched against a documented rule base covering 12 process types across 9 departments. It produces the solution, tools, complexity, cost, savings, risks, human oversight, priority and timeline.
3. **Deterministic ROI**: conservative, expected and optimistic scenarios, computed with published formulas. *Productivity value* (released capacity) is always reported separately from *cash savings*.
4. **Executive dashboard, roadmap and governance**: every chart is derived from stored assessment data.
5. **Optional AI enrichment**: an OpenAI-compatible model can rewrite narrative text using schema-validated structured output. AI-suggested numbers are quarantined as `pending_review`; a person approves or rejects each one in the UI, and they never replace the deterministic figures.
6. **Reports**: PDF and CSV executive reports with eight sections (plus Markdown).
7. **Human-in-the-loop actions**: emailing a report or sending a roadmap to n8n needs an approval from a *different* person, and every decision is audit-logged. Five importable n8n workflows are included.

## Key features

| Area | What is implemented |
|---|---|
| Business assessment | 5-step wizard (company → organisation → processes → readiness & compliance → review), client- and server-side validation |
| Opportunity engine | 12 process categories × 9 departments; problem, solution, tools, complexity (1–5), implementation & operating cost, time savings, financial benefit, risks, oversight, priority score (0–100), quadrant, phased timeline |
| ROI calculator | Hours saved, annual capacity released, FTE equivalent, implementation & operating costs, net benefit, net *cash* benefit, payback, 1-year and 3-year ROI; three scenarios; safe handling of zero/negative/missing values; standalone calculator page |
| Executive dashboard | Readiness score, processes analysed, opportunities, annual benefits (productivity value, cash savings, net benefit), implementation cost, payback, first-year ROI, governance risk, department potential, risk distribution, prioritisation matrix, before/after hours, scenario comparison |
| Roadmap | Quick wins, first 30 days, first 90 days, six months, long-term; dependencies, resources, roles, milestones, success metrics |
| Governance | Data privacy, security, hallucination, regulatory, human oversight, vendor dependency, operational resilience, data quality, adoption readiness, each with a level, rationale, mitigations and owner |
| Reports | Downloadable **PDF** (reportlab; tables + scenario chart) and **CSV** (long format: section, subject, field, value; formula-injection safe), plus Markdown. Sections: executive summary, business assessment, opportunities, financial projections, risk assessment, recommended technology stack, roadmap, assumptions & limitations |
| Automation | Five importable n8n workflows in [`workflows/`](workflows/README.md): assessment submission, AI analysis request, executive report generation, email notification (waits for human approval, re-checks it, never sends automatically) and a human approval form. Imported and exercised in a real n8n 1.123.102 (16/16 checks) |
| AI integration | Configurable OpenAI-compatible provider, JSON-schema structured outputs, Pydantic validation, prompt-injection screening, graceful fallback; **approve/reject UI** for AI-suggested estimates; demo-only *simulated* AI suggestions (clearly labelled, no model called) so the review flow works without a key |
| UI | Sidebar navigation with eight pages, light/dark theme (persisted), responsive mobile layout with a collapsible menu, loading/error/empty states |
| Security | Input validation & sanitisation, API-key auth in production mode, rate limiting, body-size limit, security headers, CORS allow-list, parameterised ORM queries, generic error responses, secrets via env only |
| Demo mode | Three fictional companies, each with a synthetic 12-month dataset (`sample-data/datasets/`): **BrightCart Home Goods** (e-commerce), **Harborview Advisory Group** (professional services), **Ridgeline Precision Components** (manufacturing) |

## Application pages

| Page | What it shows / does |
|---|---|
| **Overview** | Executive dashboard of the active analysis (10 KPIs + 5 charts) and the three demo scenario loaders |
| **Business Assessment** | Current assessment (profile, readiness components, process inventory), 5-step wizard for a new one, list of all assessments (open, re-analyse, delete) |
| **Automation Opportunities** | AI-estimate review panel (approve/reject, reviewer recorded) and ranked opportunity cards with cost, savings, risks, oversight and timeline |
| **ROI Calculator** | Portfolio ROI by scenario for the active analysis, a single-process calculator, and the formulas |
| **Transformation Roadmap** | Five phases with dependencies, roles, milestones and success metrics; recommended technology stack |
| **Risk Assessment** | Nine governance dimensions (radar + mitigations + owners), opportunity risk distribution, risk and oversight per opportunity |
| **Reports** | PDF / CSV / Markdown downloads, report preview, requests to email the report or send it to n8n, approval queue |
| **Settings** | Theme, application mode, AI provider status, API-key presence (never the value), n8n status, reviewer name, simulated-AI toggle (demo only), reset local preferences |

The active analysis is chosen in the sidebar and remembered in the browser.

## Screenshots

Screenshots 00–14 were captured automatically from the running application (`tests/e2e/screenshots.spec.ts`) using the fictional demo data; 15–16 are pages of a downloaded PDF report rendered with `pdftoppm`.

| | |
|---|---|
| ![Overview](screenshots/01-overview-dashboard.png) **Overview / executive dashboard** (manufacturing) | ![Dark](screenshots/09-overview-dashboard-dark.png) **Dark mode** |
| ![AI review](screenshots/03-automation-opportunities-ai-review.png) **AI estimate review** (simulated suggestions, one approved, one rejected) | ![Assessment](screenshots/02-business-assessment.png) **Business assessment** |
| ![ROI](screenshots/04-roi-calculator.png) **ROI calculator** | ![Roadmap](screenshots/05-transformation-roadmap.png) **Transformation roadmap & tech stack** |
| ![Risk](screenshots/06-risk-assessment.png) **Risk assessment** | ![Reports](screenshots/07-reports.png) **Reports, downloads & approval queue** |
| ![Settings](screenshots/08-settings.png) **Settings** | ![AI review dark](screenshots/11-automation-opportunities-ai-review-dark.png) **AI review, dark mode** |
| ![PDF](screenshots/15-pdf-report-page1.png) **PDF report, page 1** | ![PDF financials](screenshots/16-pdf-report-financial-projections.png) **PDF report, financial projections** |

| Mobile | | |
|---|---|---|
| ![Mobile overview](screenshots/12-mobile-overview.png) | ![Mobile menu](screenshots/13-mobile-navigation.png) | ![Mobile reports dark](screenshots/14-mobile-reports-dark.png) |

Also: [empty state](screenshots/00-overview-empty-state.png), [settings in dark mode](screenshots/10-settings-dark.png).

## Technology stack

| Layer | Technology (version verified in development) |
|---|---|
| Frontend | React 19.3, TypeScript 5.8, Vite 6.4, Tailwind CSS 4.3, React Router 7.18, Recharts 2.15 |
| Backend | Python 3.12/3.13, FastAPI 0.115.6, Pydantic 2.10, SQLAlchemy 2.0.36, psycopg 3.2.3, httpx 0.28.1, Uvicorn 0.34, reportlab 4.2.5 (PDF) |
| Database | PostgreSQL 17 (JSONB for assessment payloads and analysis results) |
| AI | Any OpenAI-compatible Chat Completions endpoint (optional) |
| Automation | n8n 1.x (optional; 5 workflows, live-checked on n8n 1.123.102) |
| Testing | Pytest 8.3 + pytest-cov 6.0 + pypdf 5.1, Playwright 1.65 (Chromium) |
| Deployment | Docker, Docker Compose, nginx 1.27 |
| CI/CD | GitHub Actions (backend tests with Postgres service, lint/build, e2e, gitleaks secret scan) |

See [docs/DEPENDENCIES.md](docs/DEPENDENCIES.md) for the full list.

## Architecture

```mermaid
flowchart LR
  U[Browser<br/>React + Tailwind + Recharts] -->|/api JSON| API[FastAPI backend]
  subgraph Backend
    API --> V[Pydantic validation<br/>+ sanitisation]
    V --> E[Deterministic engine<br/>catalog · ROI · scoring]
    E --> G[Governance & roadmap]
    E -. optional .-> AI[AI provider adapter<br/>structured output + schema validation]
    API --> AP[Approval gate<br/>segregation of duties]
  end
  API <--> DB[(PostgreSQL<br/>assessments · analyses<br/>approvals · audit_events)]
  AI -. HTTPS .-> LLM[(OpenAI-compatible API)]
  API --> X[Report exports<br/>PDF · CSV · Markdown]
  AP -->|after approval only| N8N[(n8n workflows)]
  N8N -->|re-checks approval| API
```

```mermaid
sequenceDiagram
  participant User
  participant UI as React UI
  participant API as FastAPI
  participant Eng as Deterministic engine
  participant LLM as AI provider (optional)
  participant DB as PostgreSQL
  User->>UI: Complete assessment
  UI->>API: POST /api/assessments
  API->>API: Validate & sanitise input
  API->>Eng: analyze(assessment)
  Eng-->>API: opportunities, ROI, roadmap, governance, dashboard
  opt AI configured
    API->>LLM: delimited, redacted data + JSON schema
    LLM-->>API: JSON
    API->>API: Pydantic validation, numbers marked pending_review
  end
  API->>DB: store assessment + analysis (JSONB)
  API-->>UI: ids
  UI->>API: GET /api/analyses/{id}
```

More detail: [ARCHITECTURE.md](ARCHITECTURE.md).

## Installation

### Prerequisites

- Python 3.12+ and Node.js 20+ (developed with Node 24, CI uses Node 22)
- PostgreSQL 15+ (developed and tested against 17)

### Local development

```bash
git clone https://github.com/nayges/ai-business-transformation-auditor.git
cd ai-business-transformation-auditor
cp .env.example .env            # adjust DATABASE_URL / secrets

# Database (example using a local PostgreSQL)
createdb auditor

# Backend
python -m venv backend/.venv
source backend/.venv/bin/activate
pip install -r backend/requirements-dev.txt
cd backend && uvicorn app.main:app --reload --port 8000     # tables are created on startup

# Frontend (new terminal)
cd frontend
npm ci
npm run dev                     # http://localhost:5173 (proxies /api to :8000)
```

Open http://localhost:5173 and click **Run demo analysis** on any scenario.

## Docker setup

```bash
cp .env.example .env            # set POSTGRES_PASSWORD (and ADMIN_API_KEY for production mode)
docker compose up --build       # frontend http://localhost:8080, API http://localhost:8000/docs
docker compose --profile automation up --build   # also starts n8n on http://localhost:5678
```

> **Honesty note:** Docker was not available in the environment where this project was built, so the
> Dockerfiles and `docker-compose.yml` have **not** been executed yet. The YAML was syntax-checked, and the
> same services were run natively (PostgreSQL 17, Uvicorn and Vite) for all tests and screenshots. CI on GitHub
> Actions runs the native path. See [Known limitations](#known-limitations).

## Environment configuration

| Variable | Default | Purpose |
|---|---|---|
| `APP_MODE` | `demo` | `demo` = open access + fictional scenarios; `production` = `X-API-Key` required on all `/api` routes except health/meta |
| `DATABASE_URL` | `postgresql+psycopg://…/auditor` | SQLAlchemy URL |
| `AI_PROVIDER` | `deterministic` | Set to `openai-compatible` to enable AI narrative |
| `AI_BASE_URL` / `AI_MODEL` / `AI_API_KEY` | OpenAI defaults / empty | Any OpenAI-compatible endpoint (OpenAI, Azure-compatible gateways, local servers) |
| `ADMIN_API_KEY` | empty | Required in production mode; the API fails closed (503) if missing |
| `N8N_WEBHOOK_URL` | empty | Production URL of workflow 3 (executive report generation); called only after approval. If empty, approvals are recorded without dispatch |
| `AUDITOR_EMAIL_FROM` | `audits@example.com` | Sender used by n8n workflow 4 (the app itself never sends email) |
| `CORS_ORIGINS` | localhost dev origins | Comma-separated allow-list |
| `RATE_LIMIT_PER_MINUTE` | `120` | Per-client-IP limit on `/api/*` |

Secrets are only read from the environment. `.env` is git-ignored, and `.env.example` contains no real values.

## API documentation

Interactive OpenAPI docs are served at `http://localhost:8000/docs` when the backend is running. Summary:

| Method & path | Description |
|---|---|
| `GET /api/health` | Liveness + database check |
| `GET /api/meta` | Mode, AI status, configuration status for Settings (key *presence* only), enums for the UI |
| `POST /api/assessments` | Validate, store and analyse an assessment → `{assessment_id, analysis_id}`; `?simulate_ai=true` (demo only) adds simulated AI suggestions |
| `GET /api/assessments` | List assessments with headline KPIs |
| `GET /api/assessments/{id}` · `DELETE …` | Read / delete (cascades to analyses) |
| `POST /api/assessments/{id}/analyze` | Re-run the analysis |
| `GET /api/analyses/{id}` | Full analysis (opportunities, portfolio, roadmap, governance, dashboard) |
| `GET /api/analyses/{id}/report.pdf` · `report.csv` · `report.md` | Executive report as PDF, CSV or Markdown (download) |
| `POST /api/analyses/{id}/ai-estimates/{opp}/review` | Explicit human review of AI-suggested numbers |
| `POST /api/calculate/roi` | Stand-alone deterministic ROI calculator |
| `GET /api/demo/scenarios` · `POST /api/demo/scenarios/{key}/load` | Fictional demo data |
| `POST /api/analyses/{id}/actions` | Request `send_roadmap_to_n8n` or `send_email_report` (with `recipient`); creates a pending approval |
| `GET /api/approvals` · `GET /api/approvals/{id}` · `POST /api/approvals/{id}/decision` | Approval queue, single approval (used by n8n to re-check), decisions |

Full request/response examples: [docs/API.md](docs/API.md).

## Demo instructions

1. Start the backend and frontend (see [Installation](#installation)).
2. On **Overview**, click **Run demo analysis** for *Ridgeline Precision Components (fictional)* (manufacturing).
3. Walk through the sidebar: **Business Assessment → Automation Opportunities → ROI Calculator → Transformation Roadmap → Risk Assessment → Reports**.
4. On **Reports**, download the PDF and CSV. Enter an email recipient and request the email; in the approval queue, try approving as the requester (blocked by segregation of duties), then as a different person.
5. In **Settings**, switch to dark mode, enter a reviewer name and turn on *Simulated AI suggestions*. Load the e-commerce scenario and approve/reject the suggested estimates on **Automation Opportunities**; the dashboard totals do not change.
6. Create your own assessment under **Business Assessment → New assessment**, or use the single-process **ROI Calculator**.

Command-line walkthrough: [`demo/run_demo.sh`](demo/run_demo.sh). Generated reports for all three scenarios: [`demo/reports/`](demo/reports). Five-minute presenter script: [docs/DEMO_SCRIPT.md](docs/DEMO_SCRIPT.md).

## Testing

```bash
# Backend: unit, API integration, validation, security, AI-adapter tests (needs PostgreSQL)
export TEST_DATABASE_URL=postgresql+psycopg://auditor:<password>@localhost:5432/auditor_test
python -m pytest --cov=backend/app

# Frontend: type-check, lint, production build
cd frontend && npm run lint && npm run build

# n8n workflows: static validation runs inside pytest (tests/backend/test_workflows.py);
# live check against a real n8n (optional): workflows/live-check/run.sh

# End-to-end (Playwright starts backend + frontend if they are not running; needs DATABASE_URL)
cd tests/e2e && npm ci && npx playwright install chromium
PYTHON=../../backend/.venv/bin/python npx playwright test auditor.spec.ts
CAPTURE_SCREENSHOTS=1 npx playwright test screenshots.spec.ts   # regenerate screenshots/
```

Latest measured results (see [BENCHMARKS.md](BENCHMARKS.md) for details and environment):
**113 pytest tests passed, 99% line coverage of `backend/app`; 13/13 Playwright e2e tests passed** (incl. theme
persistence, PDF/CSV download contents, AI-estimate approve/reject, email approval and a mobile layout check);
**n8n live check 16/16** on n8n 1.123.102.

## Financial calculation methodology

All money figures come from `backend/app/services/roi.py`:

```
current_hours      = monthly_volume × minutes_per_transaction / 60
hours_saved        = current_hours × automation_rate(scenario) × adoption(scenario)
productivity_value = hours_saved × hourly_cost × 12            # capacity, NOT cash
cash_savings       = productivity_value × cash_realization_pct
net_benefit        = productivity_value − 12 × monthly_operating_cost
payback_months     = implementation_cost / (net_benefit / 12)   # "not reached" if ≤ 0
first_year_roi     = (net_benefit − implementation_cost) / implementation_cost
```

Scenario parameters, cost assumptions, scoring weights and edge-case rules are documented in
[ROI_METHODOLOGY.md](ROI_METHODOLOGY.md).

## Security considerations

Summary (full detail in [SECURITY.md](SECURITY.md)):

- Strict Pydantic schemas (`extra="forbid"`, ranges, enums, list limits) plus sanitisation of free text (HTML and control characters stripped, length capped)
- Production mode requires an API key (constant-time comparison) and fails closed when none is configured
- In-memory per-IP rate limiting, 512 KB request body limit, security headers, CORS allow-list
- SQLAlchemy ORM only (parameterised queries); generic 500/503 responses without internal details
- Prompt-injection mitigation: pattern screening and redaction, `<data>` delimiting, system-prompt rules, JSON-schema output, Pydantic validation, no tool execution by the model
- AI numbers are quarantined; deterministic numbers stay authoritative
- Human approval with segregation of duties before any outbound workflow dispatch or email; the n8n email workflow re-checks the approval through the API after resuming; audit log table
- CSV exports neutralise spreadsheet formula injection; the Settings page shows whether keys are configured, never their values
- Simulated AI is available only in demo mode (403 in production)
- No secrets in the repository (verified with a pattern scan before publishing; gitleaks runs in CI)

## Known limitations

- **Estimates, not measurements.** Automation rates and cost parameters in `catalog.py` are planning assumptions. They are not benchmarks from real deployments, and you should calibrate them with your own pilot data.
- **Docker not verified.** The Dockerfiles and compose file were written but not run, because Docker was not available in the build environment.
- **AI provider tested with mocks only.** The OpenAI-compatible adapter is covered by tests against a mocked HTTP transport. No live API key was used during development.
- **n8n checked with a local n8n, not the compose image.** The five workflows were imported and run in n8n 1.123.102 (npm) with a local SMTP sink. The `docker compose` n8n image (1.80.0) and delivery through a real mail provider were not tested.
- **Simulated AI is not AI.** The demo-only simulated provider applies fixed factors to the deterministic numbers so the review flow can be shown without a key; it is labelled as simulated everywhere it appears.
- **Rate limiter is in-memory.** It is per-process and resets on restart. Use a shared store (e.g. Redis) or an API gateway for multi-instance deployments.
- **Authentication is a single shared API key** in production mode. There are no user accounts or roles yet, so approver identity is self-declared. Integrate SSO/OIDC before real use.
- **No database migrations.** Tables are created with `create_all` on startup. Version 1.1 added `approval_requests.recipient`; an existing 1.0 database needs `ALTER TABLE approval_requests ADD COLUMN recipient varchar(254);`. Add Alembic before evolving the schema in production.
- **Single currency (USD) and no discounting** (NPV/IRR not implemented).
- Not legal or compliance advice: the governance assessment is a structured starting point only.

## Future development roadmap

- SSO/OIDC authentication with role-based approvals
- Alembic migrations; multi-tenant workspaces
- Calibrating automation rates from actual post-implementation measurements (benefits-realisation tracking)
- NPV/IRR, multi-currency, sensitivity analysis (tornado charts)
- CSV/Excel import of process inventories
- Process-mining connectors (e.g. event logs) to pre-fill volumes and handling times
- Redis-backed rate limiting and caching

## Documentation index

| Document | Purpose |
|---|---|
| [ARCHITECTURE.md](ARCHITECTURE.md) | Components, data model, request flow, design decisions |
| [ROI_METHODOLOGY.md](ROI_METHODOLOGY.md) | Formulas, assumptions, scoring, edge cases |
| [CASE_STUDY.md](CASE_STUDY.md) | Business case study (fictional manufacturing company) |
| [workflows/README.md](workflows/README.md) | n8n workflows: credentials, configuration, integration steps, validation |
| [sample-data/README.md](sample-data/README.md) | Fictional scenarios and synthetic datasets |
| [BENCHMARKS.md](BENCHMARKS.md) | Genuine test results and performance measurements |
| [SECURITY.md](SECURITY.md) | Threat model, controls, reporting |
| [CONTRIBUTING.md](CONTRIBUTING.md) · [CHANGELOG.md](CHANGELOG.md) | Contribution guide, history |
| [docs/API.md](docs/API.md) | API reference with examples |
| [docs/BEGINNER_GUIDE.md](docs/BEGINNER_GUIDE.md) | How the system works, in plain language |
| [docs/DEMO_SCRIPT.md](docs/DEMO_SCRIPT.md) | Five-minute demonstration script |
| [docs/INTERVIEW_QA.md](docs/INTERVIEW_QA.md) | Technical interview questions & answers |
| [docs/PORTFOLIO.md](docs/PORTFOLIO.md) | Repository description, topics, portfolio/LinkedIn text, resume bullets |
| [docs/AI_ASSISTED_DEVELOPMENT.md](docs/AI_ASSISTED_DEVELOPMENT.md) | Transparency note on AI-assisted development |
| [docs/DEPENDENCIES.md](docs/DEPENDENCIES.md) | Pinned dependency versions |

## License

[MIT](LICENSE)
