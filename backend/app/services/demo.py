"""Fictional demonstration scenarios (loaded from sample-data/)."""
from __future__ import annotations

import json
import os
from functools import lru_cache
from pathlib import Path

SCENARIO_FILES = {
    "ecommerce": "ecommerce_brightcart.json",
    "professional-services": "professional_services_harborview.json",
    "manufacturing": "manufacturing_ridgeline.json",
}
SCENARIO_LABELS = {
    "ecommerce": "E-commerce",
    "professional-services": "Professional services",
    "manufacturing": "Manufacturing",
}


def data_dir() -> Path:
    env = os.environ.get("SAMPLE_DATA_DIR")
    if env:
        return Path(env)
    here = Path(__file__).resolve()
    for parent in here.parents:
        cand = parent / "sample-data"
        if cand.is_dir():
            return cand
    return Path("/app/sample-data")


@lru_cache
def load_scenarios() -> dict[str, dict]:
    out = {}
    for key, fname in SCENARIO_FILES.items():
        with open(data_dir() / fname, encoding="utf-8") as f:
            out[key] = json.load(f)
    return out
