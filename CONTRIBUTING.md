# Contributing

Thanks for your interest! This is a portfolio project, but issues and pull requests are welcome.

## Development setup

See the [README](README.md#installation). In short: PostgreSQL, `pip install -r backend/requirements-dev.txt`,
`npm ci` in `frontend/` and `tests/e2e/`.

## Before opening a pull request

```bash
python -m pytest --cov=backend/app             # all backend tests must pass
(cd frontend && npm run lint && npm run build)  # no lint/type errors
(cd tests/e2e && npx playwright test auditor.spec.ts)
```

## Guidelines

- **Financial logic** lives in `backend/app/services/roi.py` and `engine.py`. Any change must come with
  tests and an update to `ROI_METHODOLOGY.md`.
- **Never** let AI-generated values flow into totals, charts or reports without an explicit review step.
- **Never commit secrets** or real business data. Sample data must be clearly fictional.
- **Benchmarks** in `BENCHMARKS.md` must be measured, not estimated. Include the environment.
- Keep commits focused and messages descriptive (imperative mood).
- New UI features should include a Playwright test where practical.

## Code style

- Python: type hints, small pure functions in `services/`, routers thin.
- TypeScript: strict mode, functional components, Tailwind utility classes.
