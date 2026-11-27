"""Generate the FICTIONAL demo scenarios and their synthetic datasets.

Single source of truth for the three demo companies. Running this script (deterministic, fixed seed)
writes:
  sample-data/<file>.json                        assessment input loaded by the app
  sample-data/datasets/<key>_process_inventory.csv
  sample-data/datasets/<key>_monthly_volumes.csv 12 months of synthetic transaction counts

Each process's ``monthly_volume`` in the JSON is the 12-month average of its synthetic series, so the
assessment is traceable to the dataset. All companies, people and numbers are invented.

Usage: python demo/generate_synthetic_data.py
"""
from __future__ import annotations

import csv
import json
import math
import random
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "sample-data"
SEED = 20261126
MONTHS = [f"{y}-{m:02d}" for y, m in [(2025, 12)] + [(2026, i) for i in range(1, 12)]]

# seasonality profiles (multipliers by month index 0..11 for Dec-2025..Nov-2026)
SEASONALITY = {
    "retail": [1.45, 0.85, 0.80, 0.90, 0.95, 1.00, 0.95, 0.90, 0.95, 1.00, 1.05, 1.30],
    "services": [0.80, 1.05, 1.10, 1.25, 1.20, 1.00, 0.85, 0.80, 1.00, 1.05, 1.00, 0.95],
    "manufacturing": [0.85, 0.95, 1.00, 1.05, 1.05, 1.00, 0.90, 0.85, 1.05, 1.10, 1.10, 1.05],
    "flat": [1.0] * 12,
}

SCENARIOS = [
    {
        "key": "ecommerce",
        "file": "ecommerce_brightcart.json",
        "season": "retail",
        "_summary": "FICTIONAL e-commerce retailer (home goods), cloud-native stack, high seasonal support volume.",
        "company_name": "BrightCart Home Goods (fictional)",
        "industry": "E-commerce / Online retail",
        "employees": 95,
        "revenue_range": "10m_50m",
        "departments": ["marketing", "customer_service", "operations", "finance", "sales"],
        "existing_systems": ["Shopify Plus", "HubSpot", "Gorgias", "NetSuite", "Slack", "Google Workspace", "Klaviyo", "ShipStation"],
        "default_hourly_cost": 32,
        "bottlenecks": [
            "Where-is-my-order and return requests flood support after promotions",
            "Product descriptions for new SKUs take days to write",
            "Payment processor payouts are reconciled manually",
        ],
        "technology_readiness": 4,
        "data_availability": 4,
        "compliance_requirements": ["PCI-DSS", "GDPR"],
        "handles_personal_data": True,
        "cash_realization_pct": 35,
        "processes": [
            ("Order status & returns support", "customer_service", "customer_inquiry", "Agents answer where-is-my-order and return eligibility questions via chat and email.", 9000, 4, 26, 2, ["Gorgias", "Shopify Plus", "ShipStation"], "retail"),
            ("Product description writing", "marketing", "content_creation", "Copywriters write descriptions and SEO metadata for new SKUs.", 300, 35, 38, 0, ["Shopify Plus"], "flat"),
            ("Payout reconciliation", "finance", "reconciliation", "Finance matches payment processor payouts, fees and refunds to orders in NetSuite.", 1700, 3, 45, 2, ["Shopify Plus", "NetSuite"], "retail"),
            ("Wholesale lead routing", "sales", "lead_management", "Wholesale enquiries are reviewed and assigned to account managers by hand.", 160, 10, 40, 0, ["HubSpot"], "flat"),
            ("Inventory sync & stock alerts", "operations", "data_entry", "Ops staff update stock levels from supplier spreadsheets and notify the team.", 600, 6, 30, 6, ["Shopify Plus", "NetSuite", "Slack"], "flat"),
            ("Weekly marketing performance report", "marketing", "reporting", "Marketing analyst compiles campaign and channel performance every Monday.", 4, 240, 42, 1, ["Klaviyo", "HubSpot", "Shopify Plus"], "flat"),
        ],
    },
    {
        "key": "professional-services",
        "file": "professional_services_harborview.json",
        "season": "services",
        "_summary": "FICTIONAL accounting & advisory firm, document- and email-heavy client work, SOC 2 scope.",
        "company_name": "Harborview Advisory Group (fictional)",
        "industry": "Professional services (accounting & advisory)",
        "employees": 140,
        "revenue_range": "10m_50m",
        "departments": ["sales", "finance", "operations", "human_resources", "it", "executive"],
        "existing_systems": ["Microsoft 365", "Xero", "HubSpot", "Karbon", "SharePoint", "DocuSign", "Microsoft Teams"],
        "default_hourly_cost": 65,
        "bottlenecks": [
            "Partners spend evenings writing proposals from old documents",
            "Chasing clients for missing documents delays engagements",
            "Billing requires reconciling timesheets across three systems",
        ],
        "technology_readiness": 3,
        "data_availability": 3,
        "compliance_requirements": ["SOC 2", "PIPEDA"],
        "handles_personal_data": True,
        "cash_realization_pct": 20,
        "processes": [
            ("Client onboarding & KYC checks", "operations", "onboarding", "Collecting ID, engagement letters and conflict checks for new clients.", 35, 180, 70, 4, ["Karbon", "DocuSign", "SharePoint"], "services"),
            ("Timesheet-to-invoice billing", "finance", "reconciliation", "Billing team reconciles timesheets with engagement budgets and prepares invoices in Xero.", 620, 12, 55, 3, ["Karbon", "Xero", "Microsoft 365"], "services"),
            ("Proposal drafting", "sales", "content_creation", "Managers assemble proposals from previous documents and rate cards.", 40, 240, 110, 0, ["Microsoft 365", "HubSpot"], "flat"),
            ("Client document request follow-ups", "operations", "communication", "Staff email and call clients to chase missing tax and audit documents.", 1300, 4, 48, 2, ["Microsoft 365", "Karbon"], "services"),
            ("Engagement status reporting", "executive", "reporting", "Weekly status packs on WIP, budget burn and deadlines for partners.", 60, 90, 95, 2, ["Karbon", "Xero", "Excel"], "flat"),
            ("Meeting scheduling", "operations", "scheduling", "Assistants coordinate client meetings across partner calendars.", 900, 6, 45, 1, ["Microsoft 365"], "services"),
            ("Expense report approvals", "finance", "approval_workflow", "Expense claims are emailed with receipts and approved by managers.", 700, 8, 55, 3, ["Microsoft 365", "Xero"], "flat"),
            ("IT access requests", "it", "it_support", "Access to client folders and apps is requested and granted manually.", 120, 15, 60, 0, ["Microsoft 365", "SharePoint"], "flat"),
        ],
    },
    {
        "key": "manufacturing",
        "file": "manufacturing_ridgeline.json",
        "season": "manufacturing",
        "_summary": "FICTIONAL precision-machining manufacturer, ERP plus spreadsheets, low data maturity on the shop floor.",
        "company_name": "Ridgeline Precision Components (fictional)",
        "industry": "Manufacturing (precision machined parts)",
        "employees": 610,
        "revenue_range": "50m_250m",
        "departments": ["operations", "procurement", "finance", "customer_service", "sales", "human_resources", "it", "executive"],
        "existing_systems": ["Epicor Kinetic ERP", "Excel", "Microsoft 365", "Salesforce", "Fiix CMMS", "UPS WorldShip", "ADP"],
        "default_hourly_cost": 38,
        "bottlenecks": [
            "Purchase orders and supplier confirmations are re-keyed into the ERP",
            "Supplier invoices are three-way matched by hand",
            "Quality inspection data lives in spreadsheets and paper travellers",
        ],
        "technology_readiness": 3,
        "data_availability": 2,
        "compliance_requirements": ["ISO 27001", "SOX"],
        "handles_personal_data": False,
        "cash_realization_pct": 30,
        "processes": [
            ("Purchase order entry & confirmations", "procurement", "data_entry", "Buyers key purchase orders and supplier confirmations into Epicor.", 1400, 9, 40, 4, ["Epicor Kinetic ERP", "Microsoft 365"], "manufacturing"),
            ("Supplier invoice three-way matching", "finance", "reconciliation", "AP matches invoices to POs and goods receipts before payment.", 2100, 7, 42, 3, ["Epicor Kinetic ERP", "Excel", "Microsoft 365"], "manufacturing"),
            ("Shipping document preparation", "operations", "document_processing", "Packing lists, bills of lading and certificates of conformance are prepared per shipment.", 1800, 5, 34, 2, ["Epicor Kinetic ERP", "UPS WorldShip"], "manufacturing"),
            ("Customer order status inquiries", "customer_service", "customer_inquiry", "Inside sales answers order status and lead-time questions by phone and email.", 1300, 6, 36, 1, ["Salesforce", "Epicor Kinetic ERP"], "manufacturing"),
            ("Quality inspection reporting", "operations", "reporting", "Quality engineers compile inspection results and non-conformance reports.", 220, 45, 52, 3, ["Excel", "Epicor Kinetic ERP"], "manufacturing"),
            ("Production schedule updates", "operations", "scheduling", "Planners rebuild the weekly machine schedule when orders or materials change.", 160, 60, 50, 5, ["Epicor Kinetic ERP", "Excel"], "manufacturing"),
            ("Maintenance work order approvals", "operations", "approval_workflow", "Maintenance requests are approved by supervisors by email before scheduling.", 450, 12, 45, 2, ["Fiix CMMS", "Microsoft 365"], "flat"),
            ("Sales quote preparation", "sales", "lead_management", "Estimators qualify RFQs and prepare quotes from drawings and cost sheets.", 260, 35, 55, 4, ["Salesforce", "Excel"], "manufacturing"),
            ("New hire onboarding", "human_resources", "onboarding", "HR collects paperwork, safety training records and creates accounts for new hires.", 18, 300, 40, 5, ["ADP", "Microsoft 365"], "flat"),
        ],
    },
]


def series(base: float, season: str, rng: random.Random) -> list[int]:
    prof = SEASONALITY[season]
    trend = [1 + 0.004 * i for i in range(12)]  # slight growth
    return [max(0, round(base * prof[i] * trend[i] * rng.gauss(1.0, 0.04))) for i in range(12)]


def main() -> None:
    rng = random.Random(SEED)
    (OUT / "datasets").mkdir(parents=True, exist_ok=True)
    for sc in SCENARIOS:
        procs = []
        with open(OUT / "datasets" / f"{sc['key']}_monthly_volumes.csv", "w", newline="") as f:
            w = csv.writer(f)
            w.writerow(["process", "department", *MONTHS, "average"])
            for name, dept, cat, desc, base, minutes, cost, err, systems, season in sc["processes"]:
                vals = series(base, season, rng)
                avg = sum(vals) / 12
                w.writerow([name, dept, *vals, round(avg, 1)])
                procs.append({
                    "name": name, "department": dept, "category": cat, "description": desc,
                    "monthly_volume": round(avg), "avg_minutes_per_transaction": minutes, "hourly_cost": cost,
                    "error_rate_pct": err, "systems_involved": systems,
                })
        with open(OUT / "datasets" / f"{sc['key']}_process_inventory.csv", "w", newline="") as f:
            w = csv.writer(f)
            w.writerow(["process", "department", "category", "avg_monthly_volume", "avg_minutes_per_transaction",
                        "hourly_cost_usd", "error_rate_pct", "systems_involved", "description"])
            for p in procs:
                w.writerow([p["name"], p["department"], p["category"], p["monthly_volume"], p["avg_minutes_per_transaction"],
                            p["hourly_cost"], p["error_rate_pct"], "; ".join(p["systems_involved"]), p["description"]])
        doc = {
            "_summary": sc["_summary"],
            "_fictional": True,
            "_dataset": f"datasets/{sc['key']}_monthly_volumes.csv (monthly_volume = 12-month average)",
            **{k: v for k, v in sc.items() if k not in {"key", "file", "season", "_summary", "processes"}},
            "processes": procs,
        }
        (OUT / sc["file"]).write_text(json.dumps(doc, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
        print(f"wrote {sc['file']} ({len(procs)} processes)")


if __name__ == "__main__":
    main()
