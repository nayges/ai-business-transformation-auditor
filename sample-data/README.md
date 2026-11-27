# Sample data

All three companies below are **fictional**. Names, figures and processes were invented for
demonstration and do not describe any real organisation. They are loaded by the
"Demo scenarios" page (`POST /api/demo/scenarios/{key}/load`).

| File | Scenario | Profile |
|---|---|---|
| `northwind_logistics.json` | Northwind Freight & Logistics | 420 employees, document-heavy, SOX/PIPEDA |
| `maple_health_clinics.json` | Maple Health Clinics | 180 employees, low data maturity, HIPAA/PIPEDA |
| `brightcart_retail.json` | BrightCart Home Goods | 95 employees, cloud-native, PCI-DSS/GDPR |

Keys starting with `_` (e.g. `_summary`) are metadata and are stripped before validation.
