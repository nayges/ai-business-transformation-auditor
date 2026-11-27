"""Measure engine and API latency on the local machine.

Usage (backend running on :8000 against PostgreSQL):
    python backend/scripts/benchmark.py --base-url http://localhost:8000 --n 50

Prints a Markdown table. Results depend heavily on hardware; they are recorded in BENCHMARKS.md
together with the environment they were measured on.
"""
from __future__ import annotations

import argparse
import json
import statistics
import sys
import time
from pathlib import Path

import httpx

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "backend"))

from app.schemas import AssessmentInput  # noqa: E402
from app.services import engine  # noqa: E402


def pct(values: list[float], q: float) -> float:
    s = sorted(values)
    k = max(0, min(len(s) - 1, round(q * (len(s) - 1))))
    return s[k]


def row(name: str, samples: list[float]) -> str:
    ms = [x * 1000 for x in samples]
    return f"| {name} | {len(ms)} | {statistics.median(ms):.2f} | {pct(ms, 0.95):.2f} | {max(ms):.2f} |"


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--base-url", default="http://localhost:8000")
    ap.add_argument("--n", type=int, default=50)
    args = ap.parse_args()

    raw = json.loads((ROOT / "sample-data" / "manufacturing_ridgeline.json").read_text())
    raw = {k: v for k, v in raw.items() if not k.startswith("_")}
    data = AssessmentInput.model_validate(raw).model_dump(mode="json")

    out = ["| Operation | Samples | p50 (ms) | p95 (ms) | max (ms) |", "|---|---|---|---|---|"]
    engine.analyze(data)  # warm-up
    samples = []
    for _ in range(args.n):
        t = time.perf_counter()
        engine.analyze(data)
        samples.append(time.perf_counter() - t)
    out.append(row(f"Engine: analyze() {len(data['processes'])}-process manufacturing scenario (in-process)", samples))

    with httpx.Client(base_url=args.base_url, timeout=30) as c:
        c.get("/api/health")
        endpoints = {
            "GET /api/health (incl. DB ping)": lambda: c.get("/api/health"),
            "POST /api/assessments (validate + analyze + 2 DB writes)": lambda: c.post("/api/assessments", json=raw),
            "POST /api/calculate/roi": lambda: c.post("/api/calculate/roi", json={"monthly_volume": 1000, "minutes_per_transaction": 6, "hourly_cost": 40, "automation_rate": 0.6, "implementation_cost": 15000, "monthly_operating_cost": 300}),
        }
        created = c.post("/api/assessments", json=raw).json()
        endpoints["GET /api/analyses/{id}"] = lambda: c.get(f"/api/analyses/{created['analysis_id']}")
        endpoints["GET /api/analyses/{id}/report.md"] = lambda: c.get(f"/api/analyses/{created['analysis_id']}/report.md")
        endpoints["GET /api/analyses/{id}/report.csv"] = lambda: c.get(f"/api/analyses/{created['analysis_id']}/report.csv")
        endpoints["GET /api/analyses/{id}/report.pdf (9-page PDF)"] = lambda: c.get(f"/api/analyses/{created['analysis_id']}/report.pdf")
        for name, fn in endpoints.items():
            samples = []
            for _ in range(args.n):
                t = time.perf_counter()
                r = fn()
                samples.append(time.perf_counter() - t)
                r.raise_for_status()
            out.append(row(name, samples))
    print("\n".join(out))


if __name__ == "__main__":
    main()
