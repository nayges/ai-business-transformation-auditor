# Demo

Everything here uses **fictional** data from `sample-data/`.

## Browser demo

Follow the presenter script in [docs/DEMO_SCRIPT.md](../docs/DEMO_SCRIPT.md).

## Command-line demo

```bash
# backend running on :8000
./demo/run_demo.sh
API=http://localhost:8000 API_KEY=... ./demo/run_demo.sh   # production mode
```

The script loads the Northwind scenario, prints KPIs and top opportunities, creates an approval request,
shows that self-approval is blocked (HTTP 403), approves as a second person, and prints the start of the
Markdown report.
