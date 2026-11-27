import pytest
from pydantic import ValidationError

from app.schemas import AssessmentInput


def test_valid_minimal(minimal_assessment):
    a = AssessmentInput.model_validate(minimal_assessment)
    assert a.cash_realization_pct == 25


@pytest.mark.parametrize("field,value", [
    ("employees", 0), ("employees", -3), ("default_hourly_cost", 0), ("default_hourly_cost", -10),
    ("technology_readiness", 6), ("data_availability", 0), ("revenue_range", "huge"), ("company_name", "A"),
    ("cash_realization_pct", 101),
])
def test_rejects_invalid_company_fields(minimal_assessment, field, value):
    minimal_assessment[field] = value
    with pytest.raises(ValidationError):
        AssessmentInput.model_validate(minimal_assessment)


@pytest.mark.parametrize("field,value", [
    ("monthly_volume", -1), ("avg_minutes_per_transaction", -0.5), ("hourly_cost", -1), ("error_rate_pct", 150),
    ("department", "legal"), ("category", "magic"),
])
def test_rejects_invalid_process_fields(minimal_assessment, field, value):
    minimal_assessment["processes"][0][field] = value
    with pytest.raises(ValidationError):
        AssessmentInput.model_validate(minimal_assessment)


def test_rejects_missing_required(minimal_assessment):
    del minimal_assessment["processes"][0]["monthly_volume"]
    with pytest.raises(ValidationError):
        AssessmentInput.model_validate(minimal_assessment)


def test_rejects_unknown_fields(minimal_assessment):
    minimal_assessment["is_admin"] = True
    with pytest.raises(ValidationError):
        AssessmentInput.model_validate(minimal_assessment)


def test_rejects_empty_and_too_many_processes(minimal_assessment):
    minimal_assessment["processes"] = []
    with pytest.raises(ValidationError):
        AssessmentInput.model_validate(minimal_assessment)
    minimal_assessment["processes"] = [{"name": f"P{i}", "department": "finance", "category": "data_entry", "monthly_volume": 1, "avg_minutes_per_transaction": 1} for i in range(51)]
    with pytest.raises(ValidationError):
        AssessmentInput.model_validate(minimal_assessment)


def test_html_and_control_chars_are_stripped(minimal_assessment):
    minimal_assessment["company_name"] = "<script>alert(1)</script>Acme\x00 Corp"
    minimal_assessment["processes"][0]["description"] = "<b>bold</b>   text"
    a = AssessmentInput.model_validate(minimal_assessment)
    assert a.company_name == "alert(1)Acme Corp"
    assert a.processes[0].description == "bold text"


def test_tags_only_name_rejected(minimal_assessment):
    minimal_assessment["company_name"] = "<b></b>"
    with pytest.raises(ValidationError):
        AssessmentInput.model_validate(minimal_assessment)


def test_process_department_added_to_departments(minimal_assessment):
    minimal_assessment["processes"][0]["department"] = "sales"
    a = AssessmentInput.model_validate(minimal_assessment)
    assert "sales" in [d.value for d in a.departments]


def test_optional_hourly_cost_falls_back(minimal_assessment):
    a = AssessmentInput.model_validate(minimal_assessment)
    assert a.processes[0].hourly_cost is None
