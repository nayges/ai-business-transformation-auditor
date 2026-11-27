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

Result: **88 passed, 0 failed, 1 warning** (a third-party `DeprecationWarning` from Starlette's test client) in **1.63 s**.

| Suite | Focus | Tests |
|---|---|---|
| `test_roi.py` | Exact formula values, scenarios, zero/negative/missing/NaN/∞ handling, aggregation | 17 |
| `test_engine.py` | Determinism, opportunity completeness, sorting, dashboard ↔ portfolio consistency, readiness, governance, roadmap coverage | 11 |
| `test_validation.py` | Schema limits, enums, unknown fields, HTML/control-char stripping | 23 |
| `test_api.py` | CRUD, re-analysis, report, demo scenarios, ROI endpoint, approval flow, n8n dispatch (mocked), errors | 15 |
| `test_security.py` | Headers, production auth, fail-closed, rate limit, body limit, CORS, SQLi/XSS payloads, error leakage, prompt-injection | 16 |
| `test_ai_provider.py` | Structured output merge, quarantine of AI numbers, invalid JSON/schema/HTTP fallback, prompt delimiting/redaction | 6 |

(Counts include parametrised cases. Total = 88.)

### Coverage (line coverage of `backend/app`)

| Module | Stmts | Miss | Cover |
|---|---|---|---|
| config.py | 28 | 0 | 100% |
| db.py | 28 | 0 | 100% |
| main.py | 40 | 2 | 95% |
| models.py | 48 | 0 | 100% |
| routers/assessments.py | 125 | 10 | 92% |
| routers/system.py | 16 | 0 | 100% |
| routers/workflow.py | 62 | 2 | 97% |
| schemas.py | 118 | 0 | 100% |
| security.py | 58 | 1 | 98% |
| services/ai_provider.py | 70 | 2 | 97% |
| services/demo.py | 23 | 6 | 74% |
| services/engine.py | 130 | 0 | 100% |
| services/governance.py | 20 | 0 | 100% |
| services/report.py | 32 | 1 | 97% |
| services/roadmap.py | 31 | 1 | 97% |
| services/roi.py | 81 | 0 | 100% |
| services/sanitize.py | 20 | 0 | 100% |
| **Total** | **934** | **25** | **97%** |

## End-to-end tests (Playwright)

Command: `cd tests/e2e && npx playwright test auditor.spec.ts` (servers already running).

Result: **6 passed, 0 failed**, Playwright-reported duration **4.6 s** (5.26 s wall clock incl. start-up).

| Test | Duration |
|---|---|
| Home shows demo banner and three fictional scenarios | 353 ms |
| Demo scenario renders dashboard, opportunities, ROI, roadmap, governance and report | 1.1 s |
| Multi-step assessment validates input and produces an analysis | 1.2 s |
| Consequential action requires approval by a different person | 761 ms |
| ROI calculator handles errors and computes scenarios | 417 ms |
| Unknown analysis shows an error instead of crashing | 255 ms |

The same suite was also run with Playwright starting both servers itself (`webServer` config, no
pre-running servers): **6 passed in 6.1 s**.

## Frontend build

| Check | Result |
|---|---|
| `npm run lint` (ESLint) | 0 errors, 0 warnings (0.94 s) |
| `npm run build` (`tsc -b && vite build`) | Success; Vite reported 2.25 s, 4.62 s wall clock incl. type-check |

Bundle sizes reported by Vite:

| Asset | Size | Gzip |
|---|---|---|
| index.html | 0.81 kB | 0.44 kB |
| index.css | 25.46 kB | 5.20 kB |
| react vendor chunk | 51.09 kB | 18.02 kB |
| app chunk | 267.91 kB | 80.70 kB |
| recharts chunk | 458.95 kB | 120.62 kB |

## API & engine latency

Command (backend on a separate port with rate limiting raised so the limiter would not interfere):

```bash
python backend/scripts/benchmark.py --base-url http://localhost:8001 --n 50
```

Single client, sequential requests over loopback, Uvicorn single worker, PostgreSQL on the same host.
Northwind scenario (8 processes).

| Operation | Samples | p50 (ms) | p95 (ms) | max (ms) |
|---|---|---|---|---|
| Engine: `analyze()` 8-process scenario (in-process) | 50 | 0.42 | 0.47 | 0.54 |
| GET /api/health (incl. DB ping) | 50 | 1.48 | 2.07 | 2.12 |
| POST /api/assessments (validate + analyze + DB writes) | 50 | 6.44 | 8.59 | 10.38 |
| POST /api/calculate/roi | 50 | 1.61 | 2.52 | 3.84 |
| GET /api/analyses/{id} | 50 | 5.54 | 6.87 | 8.94 |
| GET /api/analyses/{id}/report.md | 50 | 2.89 | 3.64 | 5.15 |

These numbers describe single-user responsiveness on this machine only. **No load or concurrency
testing was performed.**

## Continuous integration (GitHub Actions)

The first CI run on GitHub failed only in the `secret-scan` job. The `gitleaks-action` could not resolve
the parent of the repository's root commit (`<root>^`) on a first push. Backend, frontend and e2e jobs
passed in that run. The job was switched to the gitleaks CLI, and run
[45935978248](https://github.com/nayges/ai-business-transformation-auditor/actions/runs/45935978248)
then passed all four jobs: **backend** (pytest + coverage on Python 3.12 with a PostgreSQL 17 service),
**frontend** (lint + build on Node 22), **e2e** (Playwright Chromium) and **secret-scan** (gitleaks).

## Not measured

- Docker image build/run times (Docker unavailable)
- Live AI provider latency or quality (no API key used; adapter tested with mocked HTTP)
- Live n8n round-trip (dispatch tested with a mocked webhook)
- Real-world accuracy of savings estimates (requires real deployments; see CASE_STUDY.md §8)
