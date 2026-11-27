# ROI Methodology

All financial outputs are produced by deterministic Python functions in
[`backend/app/services/roi.py`](backend/app/services/roi.py) and
[`backend/app/services/engine.py`](backend/app/services/engine.py), using assumptions from
[`backend/app/services/catalog.py`](backend/app/services/catalog.py). The same input always yields the same output.

> These are **planning-grade estimates**. The automation rates and cost parameters are assumptions
> chosen to be plausible for typical SME/mid-market projects. They are **not** derived from measured
> deployments. Calibrate them with your own pilot data before making investment decisions.

## 1. Per-process formulas

| Quantity | Formula |
|---|---|
| Current monthly hours | `monthly_volume × avg_minutes_per_transaction ÷ 60` |
| Monthly hours saved | `current_monthly_hours × automation_rate[scenario] × adoption_factor[scenario]` |
| Annual labour capacity released | `monthly_hours_saved × 12` |
| FTE equivalent | `annual_hours_released ÷ 1,760` (220 working days × 8 h) |
| Monthly productivity value | `monthly_hours_saved × hourly_cost` (process-specific cost, else company default) |
| Annual productivity value | `monthly_productivity_value × 12` |
| Annual cash savings | `annual_productivity_value × cash_realization_pct ÷ 100` |
| Implementation cost | `(base_cost + per_system_cost × n_systems) × (1 + 0.15 × added_complexity) × cost_multiplier[scenario]` |
| Monthly operating cost | `(opex_base + opex_per_1k × monthly_volume ÷ 1000) × cost_multiplier[scenario]` |
| Annual net benefit | `annual_productivity_value − 12 × monthly_operating_cost` |
| Annual net cash benefit | `annual_cash_savings − 12 × monthly_operating_cost` |
| First-year net | `annual_net_benefit − implementation_cost` |
| Payback period (months) | `implementation_cost ÷ (annual_net_benefit ÷ 12)` |
| First-year ROI % | `first_year_net ÷ implementation_cost × 100` |
| Three-year ROI % | `(3 × annual_net_benefit − implementation_cost) ÷ implementation_cost × 100` |

Portfolio figures are sums of per-process figures. Portfolio payback and ROI are recomputed from the
sums, not averaged.

## 2. Productivity value vs. cash savings

Saving 100 hours a month does **not** automatically save 100 × hourly cost in cash. It frees capacity
that can be redeployed to other work, absorb growth without hiring, or reduce overtime and contractor spend.
The app therefore reports:

- **Productivity value**: the economic value of released capacity (labelled "capacity, not cash").
- **Cash savings**: only the share the business expects to turn into actual spend reduction, set per
  assessment by `cash_realization_pct` (default 25%).
- **Net cash benefit**: cash savings minus operating costs. This can be negative even when productivity
  value is strongly positive, which is exactly the conversation executives need to have.

## 3. Scenarios

| Scenario | Automation rate | Adoption factor | Cost multiplier |
|---|---|---|---|
| Conservative | template `low` | 0.60 | 1.25 |
| Expected | template `mid` | 0.80 | 1.00 |
| Optimistic | template `high` | 0.95 | 0.90 |

Template automation rates are multiplied by a data-availability factor of `0.85 + 0.05 × (data_availability − 1)`
(0.85 to 1.05) and capped at 0.90.

## 4. Rule-base assumptions (excerpt)

| Category | Rates low/mid/high | Complexity | Base cost | Per system | Opex base / per 1k tx | Weeks |
|---|---|---|---|---|---|---|
| Data entry | 45/65/80% | 2 | $8,000 | $2,500 | $150 / $20 | 4 |
| Document processing | 40/60/75% | 3 | $15,000 | $3,000 | $300 / $45 | 6 |
| Customer inquiry | 25/40/55% | 3 | $18,000 | $3,000 | $400 / $60 | 8 |
| Reporting | 50/70/85% | 2 | $10,000 | $2,000 | $200 / $5 | 5 |
| Approval workflow | 35/50/65% | 2 | $9,000 | $2,000 | $150 / $10 | 4 |
| Scheduling | 50/65/80% | 1 | $5,000 | $1,500 | $100 / $10 | 3 (min. 4) |
| Reconciliation | 50/70/85% | 3 | $16,000 | $3,500 | $250 / $15 | 7 |
| Communication | 40/55/70% | 1 | $4,000 | $1,500 | $80 / $15 | 2 (min. 4) |
| Lead management | 35/50/65% | 2 | $9,000 | $2,000 | $250 / $40 | 4 |
| Content creation | 25/40/55% | 1 | $4,000 | $1,000 | $150 / $50 | 2 (min. 4) |
| IT support | 30/45/60% | 2 | $10,000 | $2,500 | $200 / $20 | 5 |
| Onboarding | 40/55/70% | 3 | $12,000 | $2,500 | $200 / $30 | 6 |

Complexity increases by 1 when a process touches ≥ 3 systems, and by 1 when technology readiness ≤ 2
(capped at 5). Each added complexity level raises implementation cost by 15% and duration by 25%.
The minimum implementation duration is 4 weeks.

## 5. Scores

**Automation readiness (0–100)** = 30% technology readiness + 30% data availability + 15% system landscape
(number of systems, capped at 8) + 10% inverse compliance burden (−20 points per strict framework:
HIPAA, SOX, PCI-DSS, GDPR, EU AI Act) + 15% process documentation (share of processes with ≥ 20-character
descriptions). Bands: ≥ 70 High, ≥ 45 Moderate, else Low.

**Priority score (0–100)** = 40% value (expected net benefit ÷ largest net benefit in the assessment)
+ 25% ease (`(5 − complexity) ÷ 4`) + 20% payback (`1 − min(payback, 24) ÷ 24`; 0 if not reached)
+ 15% inverse risk (`1 − risk_points ÷ 5`).

**Quadrant**: Quick win (value ≥ 0.4 and complexity ≤ 2), Strategic project (value ≥ 0.4), Fill-in
(complexity ≤ 2), otherwise Reconsider.

**Risk level** (points): +2 sensitive category with personal data or compliance scope, +1 strict
compliance framework, +1 customer/public-facing output, +1 complexity ≥ 4, +1 data availability ≤ 2.
≥ 4 High, ≥ 2 Medium, else Low.

## 6. Edge cases

| Situation | Behaviour |
|---|---|
| Missing (`None`), NaN, ±∞ or negative inputs inside the calculator | Treated as 0 (`safe_number`) |
| Negative or out-of-range inputs at the API | Rejected with HTTP 422 before any calculation |
| Automation rate > 1 | Clamped to 1 |
| Monthly net benefit ≤ 0 | Payback = "not reached" (`null`); if implementation cost is also 0, payback = 0 |
| Implementation cost = 0 | ROI = `null` (undefined), not infinity |
| Zero volume | Zero savings; negative net benefit equal to operating cost |
| Empty portfolio | All totals 0, ROI `null` |

All of these cases are covered by `tests/backend/test_roi.py`.

## 7. AI-generated estimates

If an AI provider is enabled, it may return `suggested_implementation_cost` and
`suggested_monthly_hours_saved`. These are stored under `ai_suggested_estimates` with
`review_status: "pending_review"` and are **never** used in any total, chart or report. A reviewer can mark
them accepted or rejected (`POST /api/analyses/{id}/ai-estimates/{opp}/review`). Accepted values are
recorded alongside the deterministic figures, and the deterministic figures remain authoritative.

## 8. Not modelled

Discounting (NPV/IRR), taxes, depreciation, inflation, change-management costs beyond the implementation
estimate, revenue uplift, and quality/error-reduction benefits. Error rates are reported qualitatively
as rework hours but not monetised.
