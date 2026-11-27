# Case Study: Ridgeline Precision Components (fictional)

> **Everything in this case study is fictional.** Ridgeline Precision Components is an invented company. Its
> processes, volumes and costs are synthetic (`sample-data/manufacturing_ridgeline.json`, generated with a fixed
> seed from the 12-month dataset in `sample-data/datasets/manufacturing_*.csv`). The figures below are
> **calculated estimates produced by this application's deterministic engine** (no AI model was used). They are
> not results measured at a real organisation. No customer, testimonial or outcome is implied.
>
> The full generated reports are in [`demo/reports/manufacturing.pdf`](demo/reports/manufacturing.pdf) and
> [`.csv`](demo/reports/manufacturing.csv).

## 1. Business context

Ridgeline is a fictional precision-machining manufacturer: 610 employees, $50M–250M revenue, running Epicor
Kinetic ERP alongside Excel, Microsoft 365, Salesforce, Fiix CMMS, UPS WorldShip and ADP. It is in scope for
ISO 27001 and SOX. Technology readiness is 3/5, but shop-floor data availability is only 2/5.

Leadership's stated bottlenecks:

- Purchase orders and supplier confirmations are re-keyed into the ERP.
- Supplier invoices are three-way matched by hand.
- Quality inspection data lives in spreadsheets and paper travellers.

## 2. Problem statement

The executive team wants to know **where AI and automation would release the most capacity, at what cost
and risk, and in what order**, without relying on vendor-supplied ROI claims.

## 3. Assessment inputs (fictional, 12-month averages of the synthetic dataset)

| Process | Dept. | Type | Volume / month | Min / tx | $/h | Error rate |
|---|---|---|---|---|---|---|
| Purchase order entry & confirmations | Procurement | Data entry | 1,461 | 9 | 40 | 4% |
| Supplier invoice three-way matching | Finance | Reconciliation | 2,163 | 7 | 42 | 3% |
| Shipping document preparation | Operations | Document processing | 1,803 | 5 | 34 | 2% |
| Customer order status inquiries | Customer service | Customer inquiry | 1,310 | 6 | 36 | 1% |
| Quality inspection reporting | Operations | Reporting | 224 | 45 | 52 | 3% |
| Production schedule updates | Operations | Scheduling | 163 | 60 | 50 | 5% |
| Maintenance work order approvals | Operations | Approval workflow | 460 | 12 | 45 | 2% |
| Sales quote preparation | Sales | Lead management | 261 | 35 | 55 | 4% |
| New hire onboarding | HR | Onboarding | 18 | 300 | 40 | 5% |

Together these processes take about 1,418 staff hours per month. Cash realisation assumption: 30%.

## 4. Solution design

The deterministic engine matched each process to a rule-base template (see ROI_METHODOLOGY.md) and adjusted
complexity, cost and risk for the systems involved, readiness, data availability and compliance scope. Key
design choices for Ridgeline:

- **Constraint-based scheduling automation** for production schedule updates, with a coordinator handling exceptions.
- **Automated data pipelines and dashboards** for quality inspection reporting; AI-written summaries are labelled as drafts.
- **Document/data capture with validation rules** feeding Epicor for purchase orders and confirmations.
- **Rules-plus-ML matching with exception queues and auditable logs** for three-way matching, because of SOX.

## 5. Results (calculated by the application)

### Portfolio, expected scenario

| Metric | Value |
|---|---|
| Automation readiness | 58.6 / 100 (Moderate) |
| Processes analysed / opportunities | 9 / 9 (all financially justified in the expected scenario) |
| Labour capacity released | 7,403 h/yr (≈ 4.2 FTE) |
| Annual productivity value (capacity) | $325,884 |
| Annual cash savings (30% realisation) | $97,765 |
| Implementation cost | $153,475 |
| Annual operating cost | $26,877 |
| Annual net benefit (productivity − opex) | $299,007 |
| Payback on productivity value | 6.2 months |
| First-year ROI on productivity value | 95% (three-year: 484%) |
| Overall governance risk | Medium (average 3.22 / 5) |

### Scenario range

| Scenario | Productivity value | Implementation | Payback | First-year ROI |
|---|---|---|---|---|
| Conservative | $173,206 | $191,844 | 16.5 months | −27% |
| Expected | $325,884 | $153,475 | 6.2 months | 95% |
| Optimistic | $482,696 | $138,128 | 3.6 months | 232% |

### Top priorities

1. **Production schedule updates**: priority 81.6, medium risk, low complexity, ≈ 76 h/month saved, payback ≈ 2.1 months.
2. **Quality inspection reporting**: priority 78.2, medium risk, ≈ 85 h/month saved, payback ≈ 3.3 months.
3. **Purchase order entry & confirmations**: priority 76.0, medium risk, ≈ 103 h/month saved, payback ≈ 3.3 months.

The largest single time saving, **supplier invoice three-way matching** (≈ 127 h/month), ranks fourth: it is
high complexity and high risk (SOX, financial data), so the engine classes it as a *strategic project*.
At the bottom, **customer order status inquiries** (priority 19.5, payback ≈ 27 months) is flagged
*reconsider*: low handling time per inquiry and a medium-complexity AI assistant do not pay back quickly.

### The cash reality check

On a **cash** basis the picture is very different: $97,765 cash savings − $26,877 operating cost =
**$70,888 net cash benefit per year**, which implies a cash payback of about 26 months
(153,475 ÷ 70,888 × 12). The conservative scenario does not pay back within the first year even on
productivity value. This is the key executive message. The programme is attractive *if* released capacity
is redeployed (absorbing order growth without hiring planners, buyers and AP clerks), not because it will cut
costs quickly.

## 6. Implementation approach (from the generated roadmap)

| Phase | Items |
|---|---|
| Quick wins (weeks 1–4) | Foundation (governance, data access, automation platform); production schedule updates; purchase order entry & confirmations |
| First 30 days | Quality inspection reporting; sales quote preparation; maintenance work order approvals |
| First 90 days | Shipping document preparation; new hire onboarding; customer order status inquiries |
| Six months | Supplier invoice three-way matching (after SOX control review) |
| Long term | AI operating model, benefits-realisation reviews, next-wave discovery |

The highest-saving item (three-way matching) is deliberately *not* a quick win. It needs ERP integration,
auditable match rules and controller sign-off. The early items build integration capability and trust first.

## 7. Risks and controls

The governance assessment rated **AI hallucination risk** and **human oversight** as *Very High*, and
**data quality** and **employee adoption readiness** as *High* (low shop-floor data availability). Data
privacy is *Very Low* because no personal data is in scope. Required controls:

- Confidence thresholds and human review queues for document extraction and any AI-drafted reply or summary.
- Controller sign-off and auditor walkthrough for matching rules (SOX); ISO 27001 controls for vendor access.
- Data clean-up of inspection spreadsheets before automating reports (data quality).
- All outbound dispatches and report emails go through the in-app approval gate (requester ≠ approver).
- Manual fallback procedures and monitoring for every automation on a critical path.

## 8. Validation methodology

How a real organisation should validate these estimates before committing:

1. **Baseline measurement.** Time-and-motion sampling or system logs for 2–4 weeks per process (volume,
   handling time, error/rework rate). Replace the self-reported inputs.
2. **Pilot with control group.** Automate one process for a subset of volume and compare handling time,
   error rate, override rate and customer impact against the non-automated subset.
3. **Calibrate the rule base.** Replace catalog automation rates and costs with pilot measurements, then
   re-run the analysis (each run is stored as a new, versioned snapshot).
4. **Benefits realisation.** Track realised hours and actual spend reduction quarterly. Report realised vs.
   estimated, and keep productivity value and cash savings separate.
5. **Governance checkpoints.** Privacy impact assessment before production, and periodic review of
   human-override rates and incidents.

## 9. What this case study demonstrates

- Turning unstructured operational pain points into a quantified, prioritised portfolio
- Separating capacity value from cash savings to avoid over-promising
- Sequencing by value, risk *and* organisational readiness, not value alone
- Embedding governance and human oversight into the delivery plan from day one
