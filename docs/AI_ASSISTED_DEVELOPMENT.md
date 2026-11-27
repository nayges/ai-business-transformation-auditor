# AI-Assisted Development: Transparency Note

This project was developed with substantial help from an AI coding assistant, working from a detailed
specification written by the repository owner (nayges).

## What the AI assistant did

- Generated most of the initial code (backend, frontend, tests, Docker/CI configuration) and documentation
  drafts from the specification.
- Ran the toolchain in a Linux development environment: installed dependencies, started PostgreSQL,
  the backend and the frontend, ran pytest and Playwright, captured screenshots, measured benchmarks.
- Fixed problems found during those runs, for example:
  - Tailwind CSS 4 rejected `@apply` of custom component classes, so the CSS was restructured.
  - Recharts animations produced half-drawn charts in automated screenshots, so animations were disabled for deterministic rendering.
  - Implementation timeline phases could add up to more weeks than the total because of rounding. The allocation was fixed and a test added.
  - Playwright 1.49's dependency installer did not support Debian 13. Upgrading to 1.65.1 fixed it.

## What the human owner did

- Defined the product scope, features, technology choices, and the honesty and security requirements
  (no fabricated results, deterministic financials, human approval for consequential actions).
- Owns the repository and the decision to publish.

## How results were kept honest

- All test results, coverage figures and timings in `BENCHMARKS.md` come from commands actually run. The
  commands are listed next to the numbers.
- Things that were **not** verified are stated explicitly: Docker execution, live AI provider calls, and
  live n8n import.
- Demo data is fictional and labelled as such in the data files, the UI, the report and the docs.
- The rule-base assumptions (automation rates, costs) are documented as planning assumptions, not as
  research findings.

## Recommendation for readers

Treat the code like any other open-source project: review it, run the tests, and calibrate the
assumptions in `backend/app/services/catalog.py` to your own context before relying on the outputs.
