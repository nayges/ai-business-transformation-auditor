# Demo

Everything here uses **fictional** data from `sample-data/` (three companies with synthetic 12-month datasets).

## Browser demo

Follow the presenter script in [docs/DEMO_SCRIPT.md](../docs/DEMO_SCRIPT.md).

## Command-line demo

```bash
# backend running on :8000
./demo/run_demo.sh                                   # manufacturing scenario
SCENARIO=ecommerce ./demo/run_demo.sh                # or professional-services
API=http://localhost:8000 API_KEY=... ./demo/run_demo.sh   # production mode
```

The script loads a scenario, prints KPIs and top opportunities, creates an n8n approval request, shows that
self-approval is blocked (HTTP 403), approves as a second person, creates an email-report request (pending:
the app never sends email itself), and downloads the PDF, CSV and Markdown reports.

## Generated reports

[`reports/`](reports) contains the PDF, CSV and Markdown reports for all three scenarios, downloaded from
the running app (deterministic engine, demo mode) by [`export_reports.sh`](export_reports.sh). Only the
"Report generated" timestamp changes between runs.

## Synthetic data

[`generate_synthetic_data.py`](generate_synthetic_data.py) regenerates the scenarios and datasets
(fixed seed). See [sample-data/README.md](../sample-data/README.md).
