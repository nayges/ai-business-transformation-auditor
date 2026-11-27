# Five-Minute Demonstration Script

**Setup (before the demo):** backend and frontend running, a fresh database, and the browser open on the Overview page.
Have `ROI_METHODOLOGY.md` open in a second tab.

---

### 0:00–0:40 · The problem

> "Every company is being told AI will save them money. The hard questions are *which* processes, *how
> much*, *at what risk*, and *in what order*. Vendor ROI numbers are usually opaque and treat freed-up hours
> as cash. I built this auditor to answer those questions transparently."

Point at the yellow banner:

> "We're in demo mode. No AI key is used, every recommendation comes from a documented rule-based engine,
> and the companies are fictional."

### 0:40–1:30 · Run a scenario

Click **Run demo analysis** on *Northwind Freight & Logistics*.

> "This is a fictional 420-person logistics company with eight manual processes. One click runs the full
> pipeline: validation, opportunity matching, ROI for three scenarios, roadmap and governance. It's stored in
> PostgreSQL as a versioned snapshot."

On the **dashboard**:

> "Readiness is 64 out of 100. In the expected scenario that's about 8,900 hours a year, roughly 5 FTE of
> capacity, worth $342k. But look at the next card: estimated *cash* savings are only $103k, because we
> assume only 30% of freed time turns into reduced spend. The tool always keeps those apart."

Hover the prioritisation matrix:

> "Value on the vertical axis, effort on the horizontal, colour shows risk."

### 1:30–2:30 · Opportunities and ROI

Open **Opportunities** and expand *Bill of lading data entry*.

> "For every process we get the problem, the recommended automation, tools, complexity, cost, time
> savings, risks, and what human oversight is required. Here it's a mandatory review queue for low-confidence
> extractions. The timeline breaks into discovery, build, pilot and rollout."

Open **ROI scenarios**:

> "Conservative, expected, optimistic. Note the conservative case: first-year ROI is negative and payback is
> 17 months. I want executives to see that range, not a single optimistic number. Every formula is documented."
(Optionally show the Methodology page.)

### 2:30–3:30 · Roadmap and governance

Open **Roadmap**:

> "Interesting point: the highest-value item is *not* a quick win. It needs integration with a custom TMS
> and a privacy review, so the plan starts with foundations and low-risk workflow automation in the first 30
> days."

Open **Governance & risk**:

> "Nine dimensions, each with a rationale, mitigations and an owner. Privacy and human oversight come out very
> high here because of personal data and SOX."

### 3:30–4:30 · Human in the loop

Open **Report & actions**, show the Markdown report, then click **Request approval**. Go to **Approvals**:

1. Approve as `analyst@example.com` → *blocked: segregation of duties*.
2. Change approver to `manager@example.com` → **approved**.

> "Sending a roadmap into an automation workflow is a consequential action. Nothing is sent until a different
> person approves, and every step is audit-logged. With an n8n webhook configured, this would trigger the
> workflow in `workflows/`."

### 4:30–5:00 · Engineering and close

> "Under the hood: FastAPI, PostgreSQL, React and TypeScript. AI is optional, through any OpenAI-compatible
> API, with schema-validated output, and AI numbers are quarantined for review. There are 88 backend tests at
> 97% coverage, six Playwright end-to-end tests, and CI on GitHub Actions. The limitations are documented
> honestly: these are estimates to calibrate with pilot data, not measured results."

Optional ending: run **New assessment** with one process to show the wizard's validation.
