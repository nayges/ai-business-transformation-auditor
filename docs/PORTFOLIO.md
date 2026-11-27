# Portfolio Material

## GitHub repository description (≤ 350 chars)

> AI business auditing platform: find automation opportunities, calculate deterministic ROI
> (conservative/expected/optimistic), plan a phased AI roadmap and assess governance risk. FastAPI ·
> PostgreSQL · React/TypeScript · Tailwind · Recharts · n8n · Playwright. Demo mode runs without an AI key.

## GitHub topics

`ai` · `business-process-automation` · `digital-transformation` · `roi-calculator` · `ai-governance` ·
`fastapi` · `postgresql` · `react` · `typescript` · `tailwindcss` · `recharts` · `n8n` · `playwright` ·
`docker` · `llm` · `enterprise-ai` · `process-optimization` · `human-in-the-loop`

## Portfolio project description

**AI Business Transformation Auditor** is a full-stack platform I built to show how organisations can
assess AI and automation opportunities responsibly. A multi-step assessment captures company profile,
processes, volumes, handling times, costs, readiness and compliance scope. A documented rule-based engine
then produces prioritised automation opportunities across nine departments, each with solution, tools,
complexity, cost, savings, risks, required human oversight and a timeline.

All financials come from a deterministic ROI calculator with three scenarios. It separates *productivity
value* (released capacity) from *cash savings*, so the tool does not over-promise. An executive dashboard,
a phased roadmap (quick wins to long term) and a nine-dimension governance assessment are all derived from
stored data. An optional OpenAI-compatible AI layer adds narrative using schema-validated structured output.
AI-suggested numbers are quarantined for human review and never override the calculations. Sending a roadmap
to an n8n workflow requires approval by a second person.

Stack: FastAPI, PostgreSQL, SQLAlchemy, Pydantic, React 19, TypeScript, Tailwind CSS 4, Recharts, n8n,
Docker Compose, GitHub Actions. Tested with 88 pytest tests (97% backend line coverage) and 6 Playwright
end-to-end tests. All three demo companies are fictional.

## LinkedIn project description

🚀 **Project: AI Business Transformation Auditor**

I built a full-stack platform that helps organisations decide *where* AI and automation are worth it and
*how* to adopt them safely.

🔍 Assesses business processes and finds automation opportunities across 9 departments
📊 Calculates ROI deterministically (conservative / expected / optimistic) and keeps released capacity separate from real cash savings
🗺️ Generates a phased roadmap (quick wins → 30/90 days → 6 months → long term)
🛡️ Scores AI governance risk across privacy, security, hallucination, regulation, oversight, vendor lock-in and more
🤝 Requires human approval, with segregation of duties, before any automation workflow (n8n) is triggered
🤖 Optional LLM layer with structured outputs and prompt-injection mitigation. AI never overrides the financial calculations

Tech: FastAPI · PostgreSQL · React · TypeScript · Tailwind · Recharts · n8n · Playwright · GitHub Actions

Demo mode runs entirely without an AI key, using three fictional companies. Feedback welcome! 👇
github.com/nayges/ai-business-transformation-auditor

#AI #DigitalTransformation #ProcessAutomation #AIGovernance #FastAPI #React

## Resume bullet points

- Built a full-stack AI business auditing platform (FastAPI, PostgreSQL, React/TypeScript, Tailwind) that
  turns process assessments into prioritised automation opportunities across 9 departments, with a
  deterministic three-scenario ROI engine that separates capacity value from cash savings.
- Designed AI governance into the product: OpenAI-compatible integration with JSON-schema structured output
  and Pydantic validation, prompt-injection screening, quarantine of AI-suggested figures for human review, and
  an approval gate with segregation of duties before n8n workflow dispatch.
- Delivered production-style engineering: 88 automated pytest tests (97% backend line coverage), 6 Playwright
  end-to-end tests, API-key auth, rate limiting, security headers, Docker Compose and a GitHub Actions CI
  pipeline with secret scanning.
