# Dependency versions

Versions verified during development on 2026-11-26.

## Backend (`backend/requirements.txt`, pinned)

| Package | Version |
|---|---|
| fastapi | 0.115.6 (starlette 0.41.3) |
| uvicorn[standard] | 0.34.0 |
| sqlalchemy | 2.0.36 |
| psycopg[binary] | 3.2.3 |
| pydantic | 2.10.4 (pydantic-core 2.27.2) |
| pydantic-settings | 2.7.0 |
| httpx | 0.28.1 |
| reportlab | 4.2.5 (PDF reports; pulls in pillow and chardet) |
| pytest (dev) | 8.3.4 |
| pytest-cov (dev) | 6.0.0 |
| pypdf (dev) | 5.1.0 (reads generated PDFs in tests) |

Python: developed on 3.13.5; CI and Docker image use 3.12.

## Frontend (`frontend/package-lock.json`)

| Package | Version |
|---|---|
| react / react-dom | 19.3.1 |
| react-router-dom | 7.18.7 |
| recharts | 2.15.4 |
| tailwindcss / @tailwindcss/vite | 4.3.5 |
| vite | 6.4.6 |
| @vitejs/plugin-react | 4.7.0 |
| typescript | 5.8.3 |
| eslint | 9.39.5 |

## E2E (`tests/e2e/package-lock.json`)

| Package | Version |
|---|---|
| @playwright/test | 1.65.1 |

## Infrastructure

| Component | Version |
|---|---|
| PostgreSQL | 17 (tested 17.12) |
| Node.js | 22 (CI/Docker), 24.22.1 (development) |
| nginx | 1.27-alpine |
| n8n | 1.80.0 image tag in compose (optional); workflows live-checked with n8n 1.123.102 from npm |
| aiosmtpd | local SMTP sink for the n8n live check only (not a project dependency) |

> Note: an attempt to use Playwright 1.49 failed because its system-dependency installer does not support
> Debian 13. Upgrading to 1.65.1 fixed it.
