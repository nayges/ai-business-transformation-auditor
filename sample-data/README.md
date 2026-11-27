# Sample data

All three companies below are **fictional**. Names, people, figures and processes were invented for
demonstration and do not describe any real organisation. They are loaded from the Overview page
(`POST /api/demo/scenarios/{key}/load`).

| Key | File | Company | Profile |
|---|---|---|---|
| `ecommerce` | `ecommerce_brightcart.json` | BrightCart Home Goods | E-commerce, 95 employees, 6 processes, cloud-native (readiness 4/5, data 4/5), PCI-DSS/GDPR |
| `professional-services` | `professional_services_harborview.json` | Harborview Advisory Group | Accounting & advisory, 140 employees, 8 processes, document/email heavy (3/5, 3/5), SOC 2/PIPEDA |
| `manufacturing` | `manufacturing_ridgeline.json` | Ridgeline Precision Components | Precision machining, 610 employees, 9 processes, ERP + spreadsheets (3/5, data 2/5), ISO 27001/SOX |

## Synthetic datasets

`datasets/` holds, per scenario:

- `<key>_monthly_volumes.csv`: 12 months (2025-12 to 2026-11) of synthetic transaction counts per process,
  with a sector seasonality profile and random noise.
- `<key>_process_inventory.csv`: the process inventory (department, category, average volume, minutes per
  transaction, hourly cost, error rate, systems, description).

Each process's `monthly_volume` in the scenario JSON is the rounded 12-month average of its series; a pytest
test (`test_dataset_matches_scenario_volumes`) checks this for every process.

Everything is produced by [`demo/generate_synthetic_data.py`](../demo/generate_synthetic_data.py) with a
fixed seed (`20261126`), so re-running it reproduces the same files.

Keys starting with `_` (`_summary`, `_fictional`, `_dataset`) are metadata and are stripped before validation.
