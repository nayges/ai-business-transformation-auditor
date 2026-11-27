import math

import pytest

from app.services import roi

BASE = dict(monthly_volume=1000, minutes_per_transaction=6, hourly_cost=40, automation_rate=0.5,
            implementation_cost=12000, monthly_operating_cost=200, cash_realization_pct=25)


def test_expected_scenario_exact_values():
    r = roi.calculate(**BASE, scenario="expected")
    assert r.current_monthly_hours == pytest.approx(100.0)
    assert r.monthly_hours_saved == pytest.approx(40.0)  # 100 h x 0.5 x 0.8 adoption
    assert r.annual_hours_released == pytest.approx(480.0)
    assert r.monthly_productivity_value == pytest.approx(1600.0)
    assert r.annual_productivity_value == pytest.approx(19200.0)
    assert r.annual_cash_savings == pytest.approx(4800.0)
    assert r.annual_operating_cost == pytest.approx(2400.0)
    assert r.annual_net_benefit == pytest.approx(16800.0)
    assert r.annual_net_cash_benefit == pytest.approx(2400.0)
    assert r.first_year_net == pytest.approx(4800.0)
    assert r.payback_months == pytest.approx(12000 / 1400)
    assert r.roi_pct == pytest.approx(40.0)
    assert r.three_year_roi_pct == pytest.approx((16800 * 3 - 12000) / 12000 * 100)


def test_conservative_applies_adoption_and_cost_multiplier():
    r = roi.calculate(**BASE, scenario="conservative")
    assert r.monthly_hours_saved == pytest.approx(100 * 0.5 * 0.6)
    assert r.implementation_cost == pytest.approx(15000)
    assert r.monthly_operating_cost == pytest.approx(250)


def test_productivity_value_is_distinct_from_cash_savings():
    r = roi.calculate(**{**BASE, "cash_realization_pct": 0})
    assert r.annual_productivity_value > 0
    assert r.annual_cash_savings == 0
    assert r.annual_net_cash_benefit == pytest.approx(-r.annual_operating_cost)


@pytest.mark.parametrize("bad", [None, -5, float("nan"), float("inf"), "abc"])
def test_safe_number_handles_missing_negative_and_invalid(bad):
    assert roi.safe_number(bad) == 0.0


def test_zero_volume_gives_zero_savings_and_no_payback():
    r = roi.calculate(**{**BASE, "monthly_volume": 0})
    assert r.monthly_hours_saved == 0
    assert r.annual_net_benefit == pytest.approx(-2400)
    assert r.payback_months is None
    assert r.roi_pct is not None and r.roi_pct < 0


def test_zero_implementation_cost_roi_undefined_and_payback_zero():
    r = roi.calculate(**{**BASE, "implementation_cost": 0})
    assert r.roi_pct is None
    assert r.payback_months == 0.0


def test_negative_inputs_are_treated_as_zero():
    r = roi.calculate(**{**BASE, "hourly_cost": -40, "implementation_cost": -1})
    assert r.annual_productivity_value == 0
    assert r.implementation_cost == 0


def test_missing_values_do_not_raise():
    r = roi.calculate(monthly_volume=None, minutes_per_transaction=None, hourly_cost=None, automation_rate=None,
                      implementation_cost=None, monthly_operating_cost=None, cash_realization_pct=None)
    assert r.annual_net_benefit == 0
    assert r.payback_months == 0.0
    assert r.roi_pct is None


def test_automation_rate_is_clamped():
    r = roi.calculate(**{**BASE, "automation_rate": 3})
    assert r.monthly_hours_saved == pytest.approx(100 * 1.0 * 0.8)


def test_scenarios_are_ordered():
    vals = [roi.calculate(**BASE, scenario=s).annual_net_benefit for s in ("conservative", "expected", "optimistic")]
    assert vals[0] < vals[1] < vals[2]


def test_payback_helper():
    assert roi.payback_period_months(1200, 100) == 12
    assert roi.payback_period_months(1200, 0) is None
    assert roi.payback_period_months(1200, -10) is None
    assert roi.payback_period_months(0, -10) == 0.0


def test_aggregate_sums_and_ratios():
    results = [roi.calculate(**BASE), roi.calculate(**{**BASE, "monthly_volume": 2000})]
    agg = roi.aggregate(results, "expected")
    assert agg["annual_productivity_value"] == pytest.approx(19200 + 38400)
    assert agg["implementation_cost"] == pytest.approx(24000)
    assert agg["fte_equivalent"] == pytest.approx((480 + 960) / 1760, abs=0.01)
    assert agg["payback_months"] == pytest.approx(24000 / ((16800 + 36000) / 12), abs=0.01)
    assert not any(isinstance(v, float) and math.isnan(v) for v in agg.values())


def test_aggregate_empty_is_safe():
    agg = roi.aggregate([], "expected")
    assert agg["annual_net_benefit"] == 0
    assert agg["roi_pct"] is None
