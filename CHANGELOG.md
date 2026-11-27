# Changelog

All notable changes to this project are documented here. Format based on
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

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
