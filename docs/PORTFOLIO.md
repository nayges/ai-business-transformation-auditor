# Portfolio Material

## GitHub repository description (≤ 350 chars)

> AI business auditing platform: find automation opportunities, deterministic 3-scenario ROI, phased roadmap,
> AI governance risk, PDF/CSV executive reports and human-approved n8n workflows. FastAPI · PostgreSQL ·
> React/TypeScript · Tailwind · Recharts · n8n · Playwright. Demo mode runs without an AI key.

## GitHub topics

`ai` · `business-process-automation` · `digital-transformation` · `roi-calculator` · `ai-governance` ·
`fastapi` · `postgresql` · `react` · `typescript` · `tailwindcss` · `recharts` · `n8n` · `playwright` ·
`docker` · `llm` · `enterprise-ai` · `process-optimization` · `human-in-the-loop`

## Portfolio project description

**AI Business Transformation Auditor** is a full-stack platform I built to show how organisations can
assess AI and automation opportunities responsibly. A multi-step assessment captures company profile,
processes, volumes, handling times, costs, readiness and compliance scope. The app has eight pages
(sidebar navigation, light/dark theme, mobile layout). A documented rule-based engine
then produces prioritised automation opportunities across nine departments, each with solution, tools,
complexity, cost, savings, risks, required human oversight and a timeline.

All financials come from a deterministic ROI calculator with three scenarios. It separates *productivity
value* (released capacity) from *cash savings*, so the tool does not over-promise. An executive dashboard,
a phased roadmap (quick wins to long term) and a nine-dimension governance assessment are all derived from
stored data. An optional OpenAI-compatible AI layer adds narrative using schema-validated structured output.
AI-suggested numbers are quarantined until a named reviewer approves or rejects them in the UI, and they never
override the calculations. Executive reports download as PDF and CSV. Emailing a report or sending a roadmap
to n8n requires approval by a second person; five importable n8n workflows (including an email workflow that
re-checks the approval before sending) were exercised in a real n8n instance.

Stack: FastAPI, PostgreSQL, SQLAlchemy, Pydantic, React 19, TypeScript, Tailwind CSS 4, Recharts, n8n,
Docker Compose, GitHub Actions. Tested with 113 pytest tests (99% backend line coverage) and 13 Playwright
end-to-end tests. All three demo companies (e-commerce, professional services, manufacturing) are fictional,
generated from synthetic datasets.

## LinkedIn project description

🚀 **Project: AI Business Transformation Auditor**

I built a full-stack platform that helps organisations decide *where* AI and automation are worth it and
*how* to adopt them safely.

🔍 Assesses business processes and finds automation opportunities across 9 departments
📊 Calculates ROI deterministically (conservative / expected / optimistic) and keeps released capacity separate from real cash savings
🗺️ Generates a phased roadmap (quick wins → 30/90 days → 6 months → long term)
🛡️ Scores AI governance risk across privacy, security, hallucination, regulation, oversight, vendor lock-in and more
📄 Exports executive reports as PDF and CSV
🤝 Requires human approval, with segregation of duties, before any report email or n8n workflow is triggered
🤖 Optional LLM layer with structured outputs and prompt-injection mitigation; AI-suggested numbers need a named reviewer's approval and never override the calculations

Tech: FastAPI · PostgreSQL · React · TypeScript · Tailwind · Recharts · n8n · Playwright · GitHub Actions

Demo mode runs entirely without an AI key, using three fictional companies (e-commerce, professional services, manufacturing). Light and dark mode, works on mobile. Feedback welcome! 👇
github.com/nayges/ai-business-transformation-auditor

#AI #DigitalTransformation #ProcessAutomation #AIGovernance #FastAPI #React

## Resume bullet points

- Built a full-stack AI business auditing platform (FastAPI, PostgreSQL, React/TypeScript, Tailwind) that
  turns process assessments into prioritised automation opportunities across 9 departments, with a
  deterministic three-scenario ROI engine that separates capacity value from cash savings.
- Designed AI governance into the product: OpenAI-compatible integration with JSON-schema structured output
  and Pydantic validation, prompt-injection screening, quarantine of AI-suggested figures for human review, and
  an approve/reject review UI for AI-suggested figures, and an approval gate with segregation of duties before
  any report email or n8n workflow dispatch (five n8n workflows, validated in pytest and in a live n8n).
- Delivered production-style engineering: 113 automated pytest tests (99% backend line coverage), 13 Playwright
  end-to-end tests (incl. dark mode, mobile, PDF/CSV downloads), PDF/CSV reporting, API-key auth, rate limiting, security headers, Docker Compose and a GitHub Actions CI
  pipeline with secret scanning.
