# Beginner's Guide: How the AI Business Transformation Auditor Works

This guide explains the system in plain language. No programming knowledge is needed for the first half.

## 1. What problem does it solve?

Imagine a company where people spend hours every week typing invoice data from PDFs into a system,
answering the same customer questions, or building the same report in Excel. Some of that work could be done
by software, either traditional automation or AI. But which tasks should come first? How much would it save?
What could go wrong?

The auditor answers those questions in a structured, honest way.

## 2. The journey, step by step

1. **You describe the business.** A five-step form asks for the company's size, departments, software, and
   most importantly the manual processes: how many times per month each one happens, how many minutes it takes,
   and what an hour of staff time costs.
2. **The engine looks for opportunities.** For each process it checks a built-in "playbook" of 12 common
   process types (data entry, document processing, customer questions, reporting and so on). The playbook says
   what kind of automation usually fits, which tools are typical, how hard it is, and roughly how much of the
   work can be automated.
3. **It does the maths.** Using simple, published formulas it calculates how many hours could be saved, what
   those hours are worth, what the project would cost to build and run, and how long until it pays for itself.
   It does this three times: conservative, expected and optimistic.
4. **It shows the results.** A dashboard summarises everything with charts. Opportunities are ranked by a
   priority score that balances value, ease, payback speed and risk.
5. **It plans and checks risks.** It builds a roadmap (what to do first, next, later) and rates nine kinds of
   risk, such as privacy, security, AI making things up ("hallucination"), regulation and staff adoption,
   each with suggested safeguards.
6. **A human stays in charge.** If you want to send the plan to an automation tool (n8n), someone *else*
   has to approve it first.

## 3. Two numbers you should never confuse

- **Productivity value**: the value of the time people get back. If 100 hours a month are saved at $40/hour,
  that's $4,000 of *capacity* a month. People can do other, more valuable work.
- **Cash savings**: money that actually stops being spent, for example less overtime or fewer contractors.
  Usually only a part of the productivity value becomes cash. You choose that percentage.

The app always shows both, so nobody mistakes freed-up time for money in the bank.

## 4. Where does AI come in?

By default it doesn't. The app runs in **demo mode** with a rule-based engine that gives the same answer every
time for the same input. If an AI service is connected, it can rewrite the explanations in richer language. It is
**not allowed** to change the numbers. If it suggests different numbers, they're put aside for a human to review.

## 5. The three demo companies

All three are **made up**:

- *Northwind Freight & Logistics*: a 420-person transport company drowning in paperwork.
- *Maple Health Clinics*: a 180-person clinic network with strict privacy rules and older systems.
- *BrightCart Home Goods*: a 95-person online shop with modern tools and lots of customer questions.

## 6. How the pieces fit (for the technically curious)

```mermaid
flowchart LR
  A[Your browser<br/>React app] -->|sends form data| B[Backend<br/>FastAPI / Python]
  B -->|checks & cleans input| C[Engine<br/>playbook + formulas]
  C --> B
  B <-->|saves results| D[(PostgreSQL database)]
  B -. optional .-> E[AI service]
  B -->|only after approval| F[n8n automation]
```

- **Frontend** (`frontend/`): the web pages you click, built with React, TypeScript and Tailwind CSS. Charts use Recharts.
- **Backend** (`backend/`): a Python FastAPI server. It validates input, runs the engine, and stores data.
- **Engine** (`backend/app/services/`): `catalog.py` is the playbook, `roi.py` does the maths, `engine.py`
  ties it together, `governance.py` and `roadmap.py` produce the risk review and plan.
- **Database**: PostgreSQL stores each assessment and each analysis result.
- **Tests** (`tests/`): automated checks that the maths is right, bad input is rejected, security controls
  work, and the web pages behave correctly.

## 7. Try it yourself

1. Follow the README's *Installation* section (or `docker compose up`).
2. Open the app and click **Run demo analysis**.
3. Click through the tabs, then try **New assessment** with a process from your own work (don't enter
   confidential data).
4. Use the **ROI calculator** to see how changing one number (say, minutes per transaction) changes the payback.

## 8. Glossary

| Term | Meaning |
|---|---|
| Automation rate | Share of a task's effort that software can take over |
| Adoption factor | Share of the work that actually goes through the new automated process |
| Implementation cost | One-off cost to build and roll out |
| Operating cost | Ongoing monthly cost (licences, AI usage, maintenance) |
| Payback period | Months until savings cover the implementation cost |
| ROI | Return on investment: net gain divided by cost |
| FTE | Full-time equivalent, about 1,760 working hours a year |
| Human-in-the-loop | A person reviews or approves before something important happens |
| Structured output | Asking an AI to answer in a strict, machine-checkable format (JSON) |
| Prompt injection | Text that tries to trick an AI into ignoring its instructions |
