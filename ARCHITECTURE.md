# Architecture

## Overview

The system is a classic three-tier web application with a deterministic analysis core and an optional,
sandboxed AI enrichment step.

```mermaid
flowchart TB
  subgraph Client
    UI[React 19 SPA<br/>Vite · Tailwind · Recharts · React Router]
  end
  subgraph Server["FastAPI (Uvicorn)"]
    MW[Middleware<br/>security headers · rate limit · body size · CORS]
    R1[routers/system.py<br/>health · meta · config status]
    R2[routers/assessments.py<br/>assessments · analyses · reports · AI review · ROI · demo]
    R3[routers/workflow.py<br/>approval gate · n8n dispatch]
    subgraph Services
      S1[schemas.py + sanitize.py<br/>validation & sanitisation]
      S2[engine.py<br/>opportunities · scoring · dashboard]
      S3[roi.py<br/>deterministic financials]
      S4[catalog.py<br/>documented rule base]
      S5[governance.py · roadmap.py]
      S6[ai_provider.py<br/>OpenAI-compatible adapter<br/>+ demo-only simulated suggestions]
      S7[report.py · exports.py<br/>Markdown · PDF · CSV]
    end
  end
  DB[(PostgreSQL 17)]
  LLM[(OpenAI-compatible API)]
  N8N[(n8n)]
  UI --> MW --> R1 & R2 & R3
  R2 --> S1 --> S2 --> S3 & S4 & S5
  R2 -.optional.-> S6 -.-> LLM
  R2 --> S7
  R2 & R3 --> DB
  R3 -->|approved only| N8N
  N8N -->|GET /api/approvals/id before email| R3
```

## Repository layout

| Path | Contents |
|---|---|
| `backend/app/` | FastAPI app (`main.py`), config, DB, ORM models, schemas, security, routers, services |
| `backend/scripts/benchmark.py` | Latency measurement script used for BENCHMARKS.md |
| `frontend/src/` | React SPA: `state.tsx` (meta, theme, active analysis, preferences in localStorage), `components/` (sidebar layout, UI primitives, loading/empty states), `pages/` (the eight sidebar pages), `views/` (dashboard, opportunity list, AI review, ROI, roadmap, governance, wizard, calculator, formulas) |
| `tests/backend/` | Pytest suites (unit, integration, validation, security, AI adapter, reports, n8n workflows) |
| `tests/e2e/` | Playwright end-to-end tests and screenshot capture |
| `sample-data/` | Three fictional demo scenarios (JSON) and their synthetic datasets (`datasets/`) |
| `workflows/` | Five n8n workflows, README (credentials, config, integration), `live-check/` |
| `demo/` | CLI demo, synthetic data generator, report export script, generated reports |
| `docs/` | API reference, guides, portfolio material |

## Data model

```mermaid
erDiagram
  assessments ||--o{ analyses : has
  analyses ||--o{ approval_requests : has
  assessments {
    string id PK
    string company_name
    string industry
    bool is_demo
    string demo_scenario
    jsonb payload "validated AssessmentInput"
    timestamptz created_at
  }
  analyses {
    string id PK
    string assessment_id FK
    string engine
    jsonb result "opportunities, portfolio, roadmap, governance, dashboard"
    timestamptz created_at
  }
  approval_requests {
    string id PK
    string analysis_id FK
    string action
    string status "pending|approved|rejected|dispatched|failed"
    string requested_by
    string decided_by
    jsonb outcome
  }
  audit_events {
    string id PK
    string event
    string subject_id
    jsonb detail
  }
```

**Why JSONB for results?** An analysis is an immutable snapshot of the engine's output at a point in
time. Storing it whole keeps every dashboard value traceable to the exact inputs and engine version,
even if the rule base changes later. Re-running an analysis creates a new row instead of mutating the old one.

## Request flow: creating an assessment

1. `POST /api/assessments` → middleware applies body-size limit, rate limit, CORS and security headers.
2. `require_api_key` dependency: open in demo mode, mandatory `X-API-Key` in production mode.
3. `AssessmentInput` validates and sanitises the payload (types, ranges, enums, list sizes, HTML stripping).
4. `engine.analyze()` runs synchronously (~0.4 ms for an 8-process assessment; see BENCHMARKS.md):
   - `build_opportunities` → catalog lookup, complexity and cost adjustments, 3 ROI scenarios per process, risk level, timeline
   - `_score` → priority score and quadrant
   - `roi.aggregate` → portfolio totals per scenario
   - `readiness_score`, `assess_governance`, `build_roadmap`, `build_dashboard`
5. `ai_provider.enrich()` returns immediately unless an AI provider and key are configured.
6. The assessment and analysis are persisted, and an audit event is written.

## Key design decisions

| Decision | Rationale |
|---|---|
| Deterministic engine as system of record | Financial figures must be reproducible and explainable. LLM output is non-deterministic and can hallucinate numbers. |
| AI limited to narrative and *suggestions* | Gives the benefit of richer language without letting AI override calculations. Suggestions need explicit human review. |
| Productivity value ≠ cash savings | Released hours only become cash if the organisation reduces spend. A separate, user-controlled `cash_realization_pct` makes this explicit. |
| Approval gate with segregation of duties | Outbound automation is a consequential action, so the requester cannot approve it themselves. |
| OpenAI-compatible HTTP adapter (httpx) instead of a vendor SDK | Provider-agnostic, easy to mock in tests, reduces vendor lock-in. |
| `create_all` instead of migrations | Keeps the portfolio project simple. Alembic is listed as a next step. |
| In-memory rate limiter | No extra infrastructure for demo/single-instance use. Documented as a limitation. |

## Reports (v1.1)

`services/exports.py` builds the PDF (reportlab platypus: tables, a bar chart of the three scenarios, page
footer, fictional-data banner) and the long-format CSV from the stored analysis result alone. The analysis
result carries `assessment_summary`, `tech_stack` and `assumptions`, so every export format is reproducible from
one JSONB snapshot without re-reading the assessment. Both formats share the same eight section titles
(`exports.SECTIONS`), and tests extract the PDF text with pypdf to check them.

## Frontend state (v1.1)

`AppProvider` (`state.tsx`) loads `/api/meta` once, keeps the *active analysis* id, theme, reviewer name and the
simulated-AI preference in `localStorage`, and loads the active analysis for every page. Pages that need an
analysis are wrapped in `RequireAnalysis`, which renders the loading, error (with retry) and empty states. The
theme is a `dark` class on `<html>`, applied by an inline script in `index.html` before first paint; Tailwind's
`dark:` variant is bound to that class (`@custom-variant`), and shared utility colours have unlayered dark
overrides in `index.css`.

## n8n integration (v1.1)

```mermaid
sequenceDiagram
  participant Req as Requester (n8n webhook / app)
  participant WF4 as n8n workflow 4 (email)
  participant API as Auditor API
  participant Appr as Approver (app or n8n form, workflow 5)
  Req->>WF4: analysis_id, recipient, requested_by
  WF4->>API: POST /analyses/{id}/actions (send_email_report)
  API-->>WF4: 202 pending
  WF4-->>Req: approval_id + resume_url
  Note over WF4: Wait node (max 72 h)
  Appr->>API: POST /approvals/{id}/decision (approver ≠ requester)
  Appr->>WF4: resume_url
  WF4->>API: GET /approvals/{id}
  alt approved by a second person
    WF4->>API: GET /analyses/{id}/report.pdf
    WF4->>WF4: Send Email (PDF attached)
  else pending / rejected / timeout
    WF4->>WF4: nothing sent
  end
```

