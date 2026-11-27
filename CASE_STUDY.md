# Case Study: Northwind Freight & Logistics (fictional)

> **Everything in this case study is fictional.** Northwind Freight & Logistics is an invented company. Its
> processes, volumes and costs were made up for demonstration (`sample-data/northwind_logistics.json`). The
> figures below are **calculated estimates produced by this application's deterministic engine**. They are
> not results measured at a real organisation. No customer, testimonial or outcome is implied.

## 1. Business context

Northwind is a fictional mid-size freight company: 420 employees, $50M–250M revenue, operating a custom
transport management system (TMS) alongside SAP Business One, Salesforce, Zendesk, Microsoft 365 and BambooHR.
It is in scope for SOX (financial controls) and PIPEDA (Canadian privacy law).

Leadership's stated bottlenecks:

- Bills of lading and proofs of delivery are re-keyed into the TMS by dispatch clerks.
- Carrier invoices are matched to shipments manually at month end.
- Customers phone and email for shipment status updates.

## 2. Problem statement

The executive team wants to know **where AI and automation would release the most capacity, at what cost
and risk, and in what order**, without relying on vendor-supplied ROI claims.

## 3. Assessment inputs (fictional)

| Process | Dept. | Type | Volume / month | Min / tx | $/h | Error rate |
|---|---|---|---|---|---|---|
| Bill of lading data entry | Operations | Document processing | 6,200 | 6 | 34 | 4% |
| Carrier invoice reconciliation | Finance | Reconciliation | 2,400 | 9 | 45 | 3% |
| Shipment status inquiries | Customer service | Customer inquiry | 5,100 | 5 | 30 | 1% |
| Weekly operations KPI report | Executive | Reporting | 4 | 360 | 55 | 2% |
| Driver onboarding | HR | Onboarding | 25 | 240 | 38 | 5% |
| Purchase order approvals | Procurement | Approval workflow | 380 | 15 | 48 | 2% |
| Inbound lead qualification | Sales | Lead management | 450 | 12 | 50 | 0% |
| Password resets & access requests | IT | IT support | 300 | 10 | 40 | 0% |

Technology readiness 3/5, data availability 3/5, cash realisation assumption 30%.

## 4. Solution design

The deterministic engine matched each process to a rule-base template (see ROI_METHODOLOGY.md) and adjusted
complexity, cost and risk for systems involved, readiness and compliance scope. Key design choices for
Northwind:

- **Document AI with human review** for bills of lading. Low-confidence extractions go to a review queue.
- **Rules-plus-ML reconciliation** for carrier invoices, with controller approval of rule changes because of SOX.
- **RAG-based draft replies** for status inquiries. Agents approve drafts during the pilot.
- **Workflow automation** for purchase approvals. Routing and reminders are automated, and humans keep the decision.

## 5. Results (calculated by the application)

### Portfolio, expected scenario

| Metric | Value |
|---|---|
| Automation readiness | 64.2 / 100 (Moderate) |
| Processes analysed / opportunities | 8 / 8 (all financially justified in the expected scenario) |
| Labour capacity released | 8,944 h/yr (≈ 5.1 FTE) |
| Annual productivity value (capacity) | $342,264 |
| Annual cash savings (30% realisation) | $102,679 |
| Implementation cost | $152,800 |
| Annual operating cost | $31,195 |
| Annual net benefit (productivity − opex) | $311,069 |
| Payback on productivity value | 5.9 months |
| First-year ROI on productivity value | 104% |
| Overall governance risk | High (average 3.89 / 5) |

### Scenario range

| Scenario | Productivity value | Implementation | Payback | First-year ROI |
|---|---|---|---|---|
| Conservative | $175,508 | $191,000 | 16.8 months | −29% |
| Expected | $342,264 | $152,800 | 5.9 months | 104% |
| Optimistic | $513,685 | $137,520 | 3.4 months | 253% |

### Top priorities

1. **Bill of lading data entry**: priority 76.6, medium risk, ≈ 283 h/month saved, payback ≈ 2.3 months.
2. **Carrier invoice reconciliation**: priority 63.1, *high* risk (SOX, financial data), payback ≈ 3.7 months.
3. **Purchase order approvals**: priority 50.9, low risk, low-medium complexity.

### The cash reality check

On a **cash** basis the picture is very different: $102,679 cash savings − $31,195 operating cost =
**$71,484 net cash benefit per year**, which implies a cash payback of roughly 25.7 months
(152,800 ÷ 71,484 × 12). The conservative scenario does not pay back within the first year even on
productivity value. This is the key executive message. The programme is attractive *if* released capacity
is redeployed to growth (absorbing volume without hiring), not because it will cut costs quickly.

## 6. Implementation approach (from the generated roadmap)

| Phase | Items |
|---|---|
| Quick wins (weeks 1–4) | Foundation: AI usage policy, integration platform (n8n), baseline metrics |
| First 30 days | Purchase order approvals; inbound lead qualification; password resets & access requests |
| First 90 days | Bill of lading document processing; shipment status inquiries; weekly KPI reporting |
| Six months | Carrier invoice reconciliation (after SOX control review); driver onboarding |
| Long term | AI operating model, benefits-realisation reviews, next-wave discovery |

The highest-value item (bill of lading) is deliberately *not* a quick win. It needs document-AI integration
with the custom TMS and a privacy review. The 30-day items build integration capability and trust first.

## 7. Risks and controls

The governance assessment rated **data privacy** and **human oversight** as *Very High* and security,
hallucination, vendor dependency and adoption readiness as *High*. Required controls:

- Redact personal data before any model call; data processing agreements with AI vendors.
- Confidence thresholds and human review queues for document extraction and customer replies.
- Controller sign-off and auditor walkthrough for reconciliation rules (SOX).
- All outbound workflow dispatches go through the in-app approval gate (requester ≠ approver).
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
