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
    R1[routers/system.py<br/>health · meta]
    R2[routers/assessments.py<br/>assessments · analyses · report · ROI · demo]
    R3[routers/workflow.py<br/>approval gate · n8n dispatch]
    subgraph Services
      S1[schemas.py + sanitize.py<br/>validation & sanitisation]
      S2[engine.py<br/>opportunities · scoring · dashboard]
      S3[roi.py<br/>deterministic financials]
      S4[catalog.py<br/>documented rule base]
      S5[governance.py · roadmap.py]
      S6[ai_provider.py<br/>OpenAI-compatible adapter]
      S7[report.py<br/>Markdown export]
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
```

## Repository layout

| Path | Contents |
|---|---|
| `backend/app/` | FastAPI app (`main.py`), config, DB, ORM models, schemas, security, routers, services |
| `backend/scripts/benchmark.py` | Latency measurement script used for BENCHMARKS.md |
| `frontend/src/` | React SPA: `pages/` (overview, wizard, assessments, ROI calculator, approvals, methodology), `pages/analysis/` (dashboard, opportunities, ROI, roadmap, governance, report) |
| `tests/backend/` | Pytest suites (unit, integration, validation, security, AI adapter) |
| `tests/e2e/` | Playwright end-to-end tests and screenshot capture |
| `sample-data/` | Three fictional demo scenarios (JSON) |
| `workflows/` | n8n workflow export |
| `demo/` | CLI demo script |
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
