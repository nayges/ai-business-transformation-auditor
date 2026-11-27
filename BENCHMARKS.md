# Benchmarks & Test Results

Every number on this page was **measured** by running the commands shown. Nothing is estimated or
extrapolated. Results depend on hardware and will differ on other machines.

## Environment

| Item | Value |
|---|---|
| Date | 2026-11-26 (America/Toronto) |
| Machine | Linux 6.12 container, 8 vCPU "Intel Xeon Processor", 15 GiB RAM (shared, other workloads running) |
| Python | 3.13.5 (CI uses 3.12) |
| Node.js / npm | 24.22.1 / 11.21.1 |
| PostgreSQL | 17.12 (Debian package, local cluster) |
| Browser for e2e | Playwright 1.65.1 Chromium headless shell |
| Docker | **Not available.** All services run natively. |

## Backend tests (pytest)

Command:

```bash
TEST_DATABASE_URL=postgresql+psycopg://auditor:***@localhost:5433/auditor_test \
  python -m pytest --cov=backend/app --cov-report=term
```

Result (v1.1): **113 passed, 0 failed, 2 warnings** (third-party `DeprecationWarning`s from Starlette's test
client and reportlab) in **1.96 s** without coverage; 3.75 s wall clock with coverage.

| Suite | Focus | Tests |
|---|---|---|
| `test_roi.py` | Exact formula values, scenarios, zero/negative/missing/NaN/∞ handling, aggregation | 17 |
| `test_engine.py` | Determinism, opportunity completeness, sorting, dashboard ↔ portfolio consistency, readiness, governance, roadmap coverage, report sections data | 12 |
| `test_validation.py` | Schema limits, enums, unknown fields, HTML/control-char stripping | 23 |
| `test_api.py` | CRUD, re-analysis, reports, the three demo scenarios, simulated AI, AI-estimate review (accept/reject/409), ROI endpoint, approval flow, email approval, n8n dispatch (mocked), errors | 20 |
| `test_security.py` | Headers, production auth, fail-closed, rate limit, body limit, CORS, SQLi/XSS payloads, error leakage, prompt-injection, config status without secrets | 16 |
| `test_ai_provider.py` | Structured output merge, quarantine of AI numbers, invalid JSON/schema/HTTP fallback, prompt delimiting/redaction | 6 |
| `test_reports.py` | PDF (text extracted with pypdf) and CSV contain all 8 sections in order, numbers match the analysis/dashboard, fictional-data labels, AI suggestions marked "not used", custom assessment + CSV formula-injection guard, content types/attachments, 404 | 5 |
| `test_workflows.py` | All 5 n8n JSON files parse, node/connection graph is valid, env/credential placeholders only, no secrets, email workflow cannot reach *Send Email* without the Wait + approval check | 14 |

(Counts include parametrised cases. Total = 113.)

### Coverage (line coverage of `backend/app`)

| Module | Stmts | Miss | Cover |
|---|---|---|---|
| config.py | 28 | 0 | 100% |
| db.py | 28 | 0 | 100% |
| main.py | 40 | 2 | 95% |
| models.py | 49 | 0 | 100% |
| routers/assessments.py | 149 | 0 | 100% |
| routers/system.py | 22 | 0 | 100% |
| routers/workflow.py | 72 | 2 | 97% |
| schemas.py | 119 | 0 | 100% |
| security.py | 58 | 1 | 98% |
| services/ai_provider.py | 82 | 2 | 98% |
| services/catalog.py | 4 | 0 | 100% |
| services/demo.py | 24 | 6 | 75% |
| services/engine.py | 147 | 0 | 100% |
| services/exports.py | 207 | 0 | 100% |
| services/governance.py | 20 | 0 | 100% |
| services/report.py | 32 | 1 | 97% |
| services/roadmap.py | 31 | 1 | 97% |
| services/roi.py | 81 | 0 | 100% |
| services/sanitize.py | 20 | 0 | 100% |
| **Total** | **1213** | **15** | **99%** |

## End-to-end tests (Playwright)

Command: `cd tests/e2e && npx playwright test auditor.spec.ts` (servers already running).

Result: **13 passed, 0 failed**, Playwright-reported duration **18.5 s**.

| Test | Duration |
|---|---|
| Overview: demo banner, sidebar with exactly the 8 pages, and the 3 fictional scenarios | 395 ms |
| Pages without an active analysis show an empty state with working calls to action | 847 ms |
| Manufacturing demo: dashboard has every required widget and all pages render the active analysis | 1.6 s |
| Theme toggle switches to dark mode and the choice persists across reloads | 772 ms |
| Reports: PDF and CSV download with all eight sections | 920 ms |
| AI review UI: simulated suggestions can be approved and rejected without changing deterministic totals | 1.5 s |
| AI review: re-run an analysis with simulated suggestions from the empty review panel | 865 ms |
| Email report request needs approval by a different person; the app never sends it | 915 ms |
| Business assessment wizard validates input and produces an analysis | 1.2 s |
| ROI calculator: validation error, then deterministic scenarios | 585 ms |
| Settings show configuration status without revealing secrets | 402 ms |
| Deep link to a missing analysis shows a notice instead of crashing | 371 ms |
| Mobile (390×844): sidebar collapses into a menu and pages fit the screen | 7.6 s |

The mobile test visits all eight pages and asserts there is no horizontal overflow on each. The same suite was
also run with Playwright starting both servers itself (`webServer` config): **13 passed in 20.2 s**.

## Frontend build

| Check | Result |
|---|---|
| `npm run lint` (ESLint) | 0 errors, 0 warnings (1.0 s) |
| `npm run build` (`tsc -b && vite build`) | Success; 481 modules, Vite reported 2.27 s |

Bundle sizes reported by Vite:

| Asset | Size | Gzip |
|---|---|---|
| index.html | 0.87 kB | 0.46 kB |
| index.css | 37.46 kB | 7.16 kB |
| react vendor chunk | 51.75 kB | 18.22 kB |
| app chunk | 305.57 kB | 90.94 kB |
| recharts chunk | 458.95 kB | 120.62 kB |

## API & engine latency

Command (rate limiting raised to 5000/min so the limiter would not interfere):

```bash
python backend/scripts/benchmark.py --base-url http://localhost:8000 --n 50
```

Single client, sequential requests over loopback, Uvicorn single worker, PostgreSQL on the same host.
Manufacturing scenario (Ridgeline, 9 processes).

| Operation | Samples | p50 (ms) | p95 (ms) | max (ms) |
|---|---|---|---|---|
| Engine: `analyze()` 9-process scenario (in-process) | 50 | 0.50 | 0.69 | 0.76 |
| GET /api/health (incl. DB ping) | 50 | 1.54 | 2.52 | 2.99 |
| POST /api/assessments (validate + analyze + DB writes) | 50 | 7.54 | 8.90 | 12.23 |
| POST /api/calculate/roi | 50 | 1.82 | 2.41 | 4.48 |
| GET /api/analyses/{id} | 50 | 6.11 | 7.60 | 46.87 |
| GET /api/analyses/{id}/report.md | 50 | 3.22 | 6.74 | 9.39 |
| GET /api/analyses/{id}/report.csv | 50 | 4.57 | 5.84 | 6.32 |
| GET /api/analyses/{id}/report.pdf (reportlab, 9 pages) | 50 | 94.86 | 104.62 | 136.84 |

The single 46.87 ms maximum for `GET /api/analyses/{id}` was an outlier on a shared machine; p95 is 7.60 ms.
These numbers describe single-user responsiveness on this machine only. **No load or concurrency
testing was performed.**

## n8n workflows (live check)

The five workflows in `workflows/` were imported into a real **n8n 1.123.102** (npm install, SQLite, local) with
test credentials, pointed at the running API and a local SMTP sink (`workflows/live-check/`). Result:
**16/16 checks passed**, including:

- Workflows 1–3: a valid assessment returned 201 and an invalid one 422; the analysis request returned a summary
  with the readiness score and a missing id returned 400; the executive-report webhook accepted the app's payload
  and rejected an unknown source with 403.
- Workflow 4 (email) answered `202` with an approval id and paused; **resuming without an approval sent no email**.
- A self-approval (approver = requester) through the workflow 5 form left the request pending and sent no email.
- After a different person approved (workflow 5 form), **exactly one email** was delivered, with the PDF report attached.
- A rejected request sent no email.

## Demo scenario results (deterministic engine, expected scenario)

Generated by `demo/export_reports.sh`; the PDF/CSV/Markdown files are in `demo/reports/`. All three companies
and their datasets are fictional and synthetic.

| Scenario | Readiness | Annual net benefit | Implementation cost | Payback | 1st-year ROI |
|---|---|---|---|---|---|
| E-commerce (BrightCart) | 81 | $135,436 | $106,275 | 11.46 mo | 4.71% |
| Professional services (Harborview) | 68.1 | $283,169 | $118,800 | 5.35 mo | 124.4% |
| Manufacturing (Ridgeline) | 58.6 | $325,884 | $153,475 | 6.16 mo | 94.82% |

## Continuous integration (GitHub Actions)

The first CI run on GitHub failed only in the `secret-scan` job. The `gitleaks-action` could not resolve
the parent of the repository's root commit (`<root>^`) on a first push. Backend, frontend and e2e jobs
passed in that run. The job was switched to the gitleaks CLI, and run
[45935978248](https://github.com/nayges/ai-business-transformation-auditor/actions/runs/45935978248)
then passed all four jobs: **backend** (pytest + coverage on Python 3.12 with a PostgreSQL 17 service),
**frontend** (lint + build on Node 22), **e2e** (Playwright Chromium) and **secret-scan** (gitleaks).

v1.1 (reports, n8n workflows, new scenarios, new UI): run
[45938986814](https://github.com/nayges/ai-business-transformation-auditor/actions/runs/45938986814)
passed all four jobs.

## Not measured

- Docker image build/run times (Docker unavailable)
- Live AI provider latency or quality (no API key used; adapter tested with mocked HTTP)
- n8n in Docker (the live check used n8n from npm, not the compose image tag) and real SMTP delivery
  (a local sink was used)
- Real-world accuracy of savings estimates (requires real deployments; see CASE_STUDY.md §8)
