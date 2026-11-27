# Five-Minute Demonstration Script

**Setup (before the demo):** backend and frontend running, a fresh database, the browser open on the Overview
page in light mode. Have `ROI_METHODOLOGY.md` open in a second tab. All figures below are what the
deterministic engine produces for the fictional demo data.

---

### 0:00–0:40 · The problem

> "Every company is being told AI will save them money. The hard questions are *which* processes, *how
> much*, *at what risk*, and *in what order*. Vendor ROI numbers are usually opaque and treat freed-up hours
> as cash. I built this auditor to answer those questions transparently."

Point at the yellow banner:

> "We're in demo mode. No AI key is used, every recommendation comes from a documented rule-based engine,
> and the three companies — e-commerce, professional services and manufacturing — are fictional, built from
> synthetic 12-month datasets."

### 0:40–1:30 · Run a scenario

Click **Run demo analysis** on *Ridgeline Precision Components* (manufacturing).

> "A fictional 610-person machining company with nine manual processes. One click runs the full pipeline:
> validation, opportunity matching, ROI for three scenarios, roadmap and governance, stored in PostgreSQL."

On the **Overview** dashboard:

> "Readiness is 58.6 out of 100 — data availability on the shop floor is low. In the expected scenario that's
> about 7,400 hours a year, roughly 4.2 FTE of capacity, worth $326k. But look at the next card: estimated
> *cash* savings are only $98k, because we assume only 30% of freed time turns into reduced spend."

Point at the prioritisation matrix and before/after chart.

### 1:30–2:30 · Opportunities and ROI

Open **Automation Opportunities** and expand *Production schedule updates*.

> "For every process: the problem, the recommended automation, tools, complexity, cost, time savings, risks,
> and the human oversight required. The timeline breaks into discovery, build, pilot and rollout."

Open **ROI Calculator**:

> "Conservative, expected, optimistic. In the conservative case first-year ROI is −27% and payback is 16.5
> months. I want executives to see that range, not a single optimistic number." Show the *Formulas* tab.

### 2:30–3:30 · Roadmap and risk

Open **Transformation Roadmap**:

> "The biggest time saver, supplier invoice three-way matching, is *not* a quick win: it's high complexity and
> under SOX, so it lands in the six-month phase. Below is the recommended technology stack."

Open **Risk Assessment**:

> "Nine governance dimensions with mitigations and owners. Hallucination risk and human oversight come out
> very high; privacy is very low because no personal data is in scope."

### 3:30–4:30 · Reports and human in the loop

Open **Reports**. Click **Download PDF** and open it briefly, then **Download CSV**.

> "Eight sections in both formats, same numbers as the dashboard."

Type `cfo@example.com` as the email recipient and click **Request: email PDF report**. In the approval queue:

1. Approve as `analyst@example.com` → *blocked: segregation of duties*.
2. Change approver to `manager@example.com` → **approved**.

> "The app never sends email itself. The n8n email workflow waits, re-checks this approval through the API,
> and only then sends the PDF."

### 4:30–5:00 · AI review, dark mode and close

Open **Settings**: switch to **Dark**, type a reviewer name, tick **Simulated AI suggestions**. Load the
e-commerce scenario and open **Automation Opportunities**: approve one suggestion, reject another.

> "These AI numbers are simulated in demo mode and clearly labelled. With a real provider they arrive the same
> way: quarantined as pending review, approved or rejected by a named person, and they never change the
> deterministic totals. Under the hood: FastAPI, PostgreSQL, React and TypeScript, 113 backend tests at 99%
> coverage, 13 Playwright end-to-end tests, five n8n workflows checked in a real n8n, and CI on GitHub
> Actions. The limitations are documented honestly: these are estimates to calibrate with pilot data."

Optional: shrink the browser to phone width to show the mobile menu.
