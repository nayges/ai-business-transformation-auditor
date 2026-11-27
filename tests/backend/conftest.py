import copy
import json
import os
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[2]
os.environ["DATABASE_URL"] = os.environ.get(
    "TEST_DATABASE_URL", "postgresql+psycopg://auditor:auditor_local_dev@localhost:5432/auditor_test"
)
os.environ.setdefault("APP_MODE", "demo")
os.environ.setdefault("SAMPLE_DATA_DIR", str(ROOT / "sample-data"))
os.environ["AI_API_KEY"] = ""
os.environ["N8N_WEBHOOK_URL"] = ""
os.environ["RATE_LIMIT_PER_MINUTE"] = "10000"

from fastapi.testclient import TestClient  # noqa: E402

from app import db  # noqa: E402
from app.config import get_settings  # noqa: E402


@pytest.fixture(scope="session", autouse=True)
def _database():
    get_settings.cache_clear()
    db.reset_engine()
    from app import models  # noqa: F401

    engine = db.get_engine()
    db.Base.metadata.drop_all(engine)
    db.Base.metadata.create_all(engine)
    yield
    db.Base.metadata.drop_all(engine)
    db.reset_engine()


@pytest.fixture(autouse=True)
def _clean_tables():
    yield
    engine = db.get_engine()
    with engine.begin() as conn:
        for table in reversed(db.Base.metadata.sorted_tables):
            conn.execute(table.delete())


@pytest.fixture
def client():
    get_settings.cache_clear()
    from app.main import create_app

    with TestClient(create_app()) as c:
        yield c


def _load(name: str) -> dict:
    with open(ROOT / "sample-data" / name, encoding="utf-8") as f:
        data = json.load(f)
    return {k: v for k, v in data.items() if not k.startswith("_")}


SCENARIO_FILES = ("ecommerce_brightcart.json", "professional_services_harborview.json", "manufacturing_ridgeline.json")


@pytest.fixture
def manufacturing() -> dict:
    return copy.deepcopy(_load("manufacturing_ridgeline.json"))


@pytest.fixture
def all_scenarios() -> list[dict]:
    return [_load(n) for n in SCENARIO_FILES]


@pytest.fixture
def minimal_assessment() -> dict:
    return {
        "company_name": "Test Co",
        "industry": "Testing",
        "employees": 10,
        "revenue_range": "1m_10m",
        "departments": ["finance"],
        "default_hourly_cost": 50,
        "technology_readiness": 3,
        "data_availability": 3,
        "processes": [
            {"name": "Invoice entry", "department": "finance", "category": "data_entry",
             "monthly_volume": 1000, "avg_minutes_per_transaction": 6}
        ],
    }
