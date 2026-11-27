import json

from app.schemas import AssessmentInput
from app.services import engine


def _analyze(raw):
    return engine.analyze(AssessmentInput.model_validate(raw).model_dump(mode="json"))


def test_engine_is_deterministic(manufacturing):
    a = _analyze(manufacturing)
    b = _analyze(manufacturing)
    assert json.dumps(a, sort_keys=True) == json.dumps(b, sort_keys=True)


def test_every_process_yields_complete_opportunity(manufacturing):
    res = _analyze(manufacturing)
    required = {"problem_description", "recommended_solution", "recommended_tools", "implementation_complexity",
                "estimated_implementation_cost", "estimated_time_savings_hours_per_month", "expected_annual_productivity_value",
                "risks_and_limitations", "human_oversight", "priority_score", "implementation_timeline", "scenarios"}
    assert len(res["opportunities"]) == len(manufacturing["processes"])
    for o in res["opportunities"]:
        assert required <= o.keys()
        assert 0 <= o["priority_score"] <= 100
        assert 1 <= o["implementation_complexity"] <= 5
        assert set(o["scenarios"]) == {"conservative", "expected", "optimistic"}
        assert sum(t["duration_weeks"] for t in o["implementation_timeline"]) == o["implementation_weeks"]


def test_opportunities_sorted_by_priority(manufacturing):
    scores = [o["priority_score"] for o in _analyze(manufacturing)["opportunities"]]
    assert scores == sorted(scores, reverse=True)


def test_dashboard_values_match_portfolio(manufacturing):
    res = _analyze(manufacturing)
    k = res["dashboard"]["kpis"]
    exp = res["portfolio"]["expected"]
    assert k["annual_productivity_value"] == exp["annual_productivity_value"]
    assert k["implementation_cost"] == exp["implementation_cost"]
    total = sum(o["scenarios"]["expected"]["annual_productivity_value"] for o in res["opportunities"])
    assert abs(total - exp["annual_productivity_value"]) < 0.1
    dept_total = sum(d["annual_productivity_value"] for d in res["dashboard"]["department_potential"])
    assert abs(dept_total - exp["annual_productivity_value"]) < 0.1
    assert sum(r["count"] for r in res["dashboard"]["risk_distribution"]) == len(res["opportunities"])


def test_readiness_score_bounds_and_ordering(all_scenarios):
    scores = {s["company_name"]: _analyze(s)["readiness"]["score"] for s in all_scenarios}
    assert all(0 <= v <= 100 for v in scores.values())
    # cloud-native retailer (readiness 4/4) must score above the manufacturer with poor data (3/2)
    assert scores["BrightCart Home Goods (fictional)"] > scores["Ridgeline Precision Components (fictional)"]


def test_governance_has_nine_dimensions_with_mitigations(manufacturing):
    g = _analyze(manufacturing)["governance"]
    assert len(g["dimensions"]) == 9
    for d in g["dimensions"]:
        assert 1 <= d["level"] <= 5 and d["mitigations"] and d["owner"]


def test_roadmap_covers_every_opportunity_once(manufacturing):
    res = _analyze(manufacturing)
    ids = [i["opportunity_id"] for p in res["roadmap"]["phases"] for i in p["items"] if i["opportunity_id"]]
    assert sorted(ids) == sorted(o["id"] for o in res["opportunities"])
    assert [p["key"] for p in res["roadmap"]["phases"]] == ["quick_wins", "first_30_days", "first_90_days", "six_months", "long_term"]


def test_unjustified_opportunity_goes_long_term(minimal_assessment):
    minimal_assessment["processes"][0]["monthly_volume"] = 1  # negligible effort
    res = _analyze(minimal_assessment)
    o = res["opportunities"][0]
    assert o["financially_justified"] is False
    long_term = [i["opportunity_id"] for i in res["roadmap"]["phases"][-1]["items"]]
    assert o["id"] in long_term


def test_sensitive_data_raises_risk(minimal_assessment):
    minimal_assessment["processes"][0]["category"] = "document_processing"
    low = _analyze(minimal_assessment)["opportunities"][0]["risk_points"]
    minimal_assessment.update(handles_personal_data=True, compliance_requirements=["HIPAA"])
    high = _analyze(minimal_assessment)["opportunities"][0]["risk_points"]
    assert high > low


def test_low_readiness_increases_complexity_and_cost(minimal_assessment):
    base = _analyze(minimal_assessment)["opportunities"][0]
    minimal_assessment["technology_readiness"] = 1
    low = _analyze(minimal_assessment)["opportunities"][0]
    assert low["implementation_complexity"] == base["implementation_complexity"] + 1
    assert low["estimated_implementation_cost"] > base["estimated_implementation_cost"]


def test_all_demo_scenarios_analyze(all_scenarios):
    for s in all_scenarios:
        res = _analyze(s)
        assert res["engine"] == "deterministic-rules-v1"
        assert res["dashboard"]["kpis"]["total_processes_analyzed"] == len(s["processes"])


def test_report_sections_present_in_analysis(manufacturing):
    res = _analyze(manufacturing)
    assert res["assessment_summary"]["company_name"] == manufacturing["company_name"]
    assert len(res["assessment_summary"]["processes"]) == len(manufacturing["processes"])
    tools = {t["tool"] for t in res["tech_stack"]}
    assert tools == {t for o in res["opportunities"] for t in o["recommended_tools"]}
    counts = [t["count"] for t in res["tech_stack"]]
    assert counts == sorted(counts, reverse=True)
    assert any("not measured" in x for x in res["assumptions"])
