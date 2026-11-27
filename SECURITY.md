# Security Policy

## Supported versions

| Version | Supported |
|---|---|
| 1.0.x | ✅ |

## Reporting a vulnerability

Please **do not open a public issue**. Use GitHub's private vulnerability reporting
(*Security → Report a vulnerability*) on this repository. Expect an acknowledgement within 5 business days.

## Threat model (summary)

| Asset | Threats | Controls |
|---|---|---|
| Business assessment data | Unauthorised access, leakage to third parties | Production mode API key; no AI calls unless explicitly configured; field sanitisation; guidance to avoid entering personal data |
| Financial outputs | Manipulation via AI hallucination or prompt injection | Deterministic engine is system of record; AI numbers quarantined as `pending_review`; schema validation |
| Database | SQL injection, credential exposure | SQLAlchemy ORM (parameterised); credentials only via env; DB port not published in compose |
| API availability | Abuse, oversized payloads | Per-IP rate limit; 512 KB body limit; validation limits on list sizes and string lengths |
| Outbound automations | Unauthorised or accidental dispatch | Approval gate, segregation of duties, audit log, nothing sent before approval |
| Browser | XSS, clickjacking | HTML stripped from inputs; React escaping; CSP, `X-Frame-Options: DENY`, `nosniff`, `Referrer-Policy` |
| Secrets | Committed keys | `.gitignore` for `.env`; `.env.example` placeholders only; pre-publish scan; gitleaks in CI |

## Implemented controls

- **Input validation**: Pydantic v2 models with `extra="forbid"`, numeric ranges (no negatives), enums,
  list/string length limits; free text normalised (NFKC), control characters and HTML tags removed.
- **Authentication**: `APP_MODE=production` requires `X-API-Key` on every `/api` route except
  `/api/health` and `/api/meta`. Comparison uses `secrets.compare_digest`. If `ADMIN_API_KEY` is missing the
  API fails closed with 503.
- **Rate limiting**: sliding window per client IP (default 120 requests/minute), HTTP 429 with `Retry-After`.
- **Error handling**: validation errors return structured 422s; database errors return a generic 503;
  unexpected errors return a generic 500 without stack traces or messages.
- **Security headers**: CSP `default-src 'none'` on API responses, `X-Frame-Options`, `X-Content-Type-Options`,
  `Referrer-Policy`, `Permissions-Policy`, `Cache-Control: no-store`; the nginx config adds a SPA-appropriate CSP.
- **CORS**: explicit origin allow-list, limited methods and headers.
- **Prompt-injection mitigation** (when AI is enabled): known injection phrases are detected and redacted.
  Untrusted text is placed inside `<data>` delimiters, and the system prompt forbids following instructions found
  in the data. The model must return JSON matching a schema, which is validated with Pydantic. Invalid
  output is discarded. The model has no tools and cannot trigger actions. Flags are recorded in `ai_status`.
- **Human approval**: `POST /api/analyses/{id}/actions` only creates a pending request. Dispatch happens
  on approval by a different person, and every step is written to `audit_events`.
- **Container hardening**: backend runs as a non-root user; nginx hides its version.

## Known gaps

- Single shared API key; no per-user identities or RBAC (approver names are self-declared).
- In-memory rate limiter (per process).
- No encryption at rest configured by the app (rely on the database/disk layer).
- Docker images not yet scanned (Docker was unavailable during development).

## Secret scan before publication

Before the first push, the repository was scanned with regular expressions for common credential formats
(OpenAI/GitHub/AWS/Slack/Google key patterns, private-key headers, `password=` assignments). Only
documented placeholders and local test-only database passwords (`auditor_local_dev`, `auditor_ci_only`)
were present. gitleaks 8.24.3 (`gitleaks detect --source . --redact`) was also run locally over the full
history before publishing and reported "no leaks found". CI runs the same scan on every push.
