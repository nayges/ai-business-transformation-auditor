# Technical Interview Questions & Answers

### 1. Why is the financial engine deterministic instead of LLM-driven?
Financial estimates drive investment decisions, so they must be reproducible, explainable and testable.
LLMs are non-deterministic and can hallucinate plausible-looking numbers. The engine applies documented
formulas to the user's inputs. Identical input gives identical output, which a unit test asserts. The LLM is
limited to narrative text and *suggestions*.

### 2. How do you stop AI-generated numbers from overriding calculations?
The AI adapter validates the model's JSON with a Pydantic schema. Narrative fields are stored under
`ai_narrative`. Numeric fields are stored under `ai_suggested_estimates` with `review_status: pending_review`.
No total, chart or report reads those fields. A reviewer can accept or reject them through a dedicated
endpoint, and even accepted values are recorded alongside the deterministic figures without replacing them.
A test asserts the portfolio is byte-identical before and after AI enrichment.

### 3. What's the difference between productivity value and cash savings?
Productivity value = hours released × loaded hourly cost. It's capacity, not cash. Cash savings only happen
if spend actually drops (overtime, contractors, avoided hires). The user sets a `cash_realization_pct`, and the
app reports net benefit and net *cash* benefit separately. In the fictional manufacturing case (Ridgeline) the
productivity payback is 6.2 months, but the cash payback is about 26 months.

### 4. How do you handle zero, negative and missing values?
At two layers. At the API boundary Pydantic rejects negatives and out-of-range values with a 422. Inside the
calculator, `safe_number` coerces `None`, NaN, ±∞ and negatives to 0, so the functions stay safe when they're
reused elsewhere. Undefined ratios return `null`: ROI with zero investment, or payback when the monthly net
benefit is ≤ 0. They never return infinity or crash. Each case has a test.

### 5. How is the priority score computed, and why those weights?
40% value (net benefit normalised to the best opportunity), 25% ease (inverse complexity), 20% payback speed
(capped at 24 months), 15% inverse risk. Value dominates, but ease and risk stop a high-value, high-risk,
complex project from automatically coming first. The weights are explicit and easy to tune. A real
engagement would calibrate them with stakeholders.

### 6. How do you mitigate prompt injection?
Defence in depth. Free text is sanitised (HTML and control characters stripped). Known injection phrases
are detected and redacted. Untrusted data goes inside `<data>` delimiters, and the system prompt says not to
follow instructions in the data. The model must return JSON matching a schema. Output is validated, and
anything invalid is discarded. The model has no tools, so it can't trigger actions. Even a successful
injection can only affect narrative text, which is labelled "AI-generated — verify".

### 7. Why store analysis results as JSONB?
An analysis is an immutable snapshot of engine output for specific inputs. JSONB keeps every dashboard value
traceable to the exact inputs and engine version, even after the rule base changes. Re-analysis creates a new
row. The relational parts (assessments, approvals, audit events) are still normal tables with foreign keys and
cascade deletes.

### 8. How does the human-approval gate work?
`POST /actions` only creates a pending `ApprovalRequest`. A decision endpoint checks the request is still
pending (409 otherwise) and that the approver differs from the requester (403). Only on approval does the backend
POST to the n8n webhook, and the result (`dispatched`/`failed`) is recorded. Every step writes an `AuditEvent`.
Tests verify nothing is sent before approval.

### 9. What security controls are in place, and what's missing?
In place: strict validation with `extra="forbid"`, sanitisation, API-key auth in production with constant-time
comparison and fail-closed behaviour, rate limiting, body-size limit, security headers, CORS allow-list, ORM-only
queries, generic error messages, and secrets only in env. Missing for real production: per-user identity and
RBAC (SSO/OIDC), a distributed rate limiter, and migrations. These are documented in SECURITY.md.

### 10. How did you test it?
113 pytest tests against a real PostgreSQL database: formula correctness with exact values, edge cases,
engine determinism, consistency between dashboard and portfolio totals, validation, API flows, security
(auth, rate limit, CORS, SQLi/XSS payloads, error leakage), the AI adapter using `httpx.MockTransport`, PDF/CSV report contents (pypdf text extraction), and static
validation of the n8n workflow graphs. Line coverage is 99%. Thirteen Playwright tests drive the real UI end to
end: wizard validation, theme persistence, PDF/CSV downloads, AI-estimate approve/reject, email approval and a
mobile overflow check. The five n8n workflows were also imported and run in a real n8n (16/16 checks). CI runs all of it with a Postgres service container.

### 11. Why an HTTP adapter instead of the OpenAI SDK?
Any OpenAI-compatible endpoint works (OpenAI, gateways, self-hosted models) with a base URL change, which
reduces vendor lock-in. It's also trivial to mock with `httpx.MockTransport`, and it keeps dependencies small.

### 12. How would you scale this?
The engine is CPU-light (~0.4 ms per 8-process analysis, measured). Scaling is mainly about the web tier and
database: run multiple Uvicorn workers behind a load balancer, move rate limiting to Redis or the gateway, add
connection pooling (PgBouncer), and add caching for read-heavy dashboards. If AI enrichment is enabled, move it
to a background job queue so request latency doesn't depend on the LLM.

### 13. How would you validate the estimates in a real engagement?
Measure baselines (system logs or time-and-motion), pilot one process with a control group, calibrate the
catalog's automation rates and costs from pilot data, re-run the analysis, then track realised vs. estimated
benefits quarterly, keeping productivity value and cash separate.

### 14. What was the hardest design trade-off?
Making the tool useful without over-claiming. A single "ROI" number is what people ask for, but it hides the
uncertainty and the capacity-vs-cash distinction. I chose three scenarios, two benefit measures, an explicit
"not reached" payback state, and visible disclaimers. It's a bit more complex, but it's honest.

### 13. How do you stop the email workflow from sending without approval?
Three layers. The app never sends email; it only records a `send_email_report` approval request. The n8n
workflow pauses at a Wait node after creating the request. When it is resumed — by the approval form or by
anyone who knows the resume URL — it does not trust the resume call: it re-reads `GET /api/approvals/{id}` and
sends only if the status is `approved`, the action is `send_email_report` and the approver differs from the
requester. A pytest test proves the Send Email node is unreachable if either the Wait or the IF node is removed,
and the live n8n check confirmed that resuming without approval, self-approval and rejection all send nothing.

### 14. Why a "simulated AI" mode?
To demonstrate and test the AI-review UI without an API key. It applies fixed factors to the deterministic
numbers, is labelled "SIMULATED" in the engine label, the narrative and the reports, and returns 403 in
production mode. It is a demo affordance, not a model.

