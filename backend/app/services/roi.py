"""Deterministic ROI calculator.

All financial figures shown in the application come from these functions. AI providers may
*suggest* numbers, but those are stored separately and never replace these results without an
explicit human review step (see ``ai_provider.py``).

Terminology (see ROI_METHODOLOGY.md):
- *Productivity value*: hours released x fully loaded hourly cost. This is capacity, not cash.
- *Cash savings*: the portion of productivity value the business expects to realise as reduced
  spend (overtime, contractors, avoided hires), set by ``cash_realization_pct``.
"""
from __future__ import annotations

import math
from dataclasses import asdict, dataclass

MONTHS_PER_YEAR = 12


@dataclass(frozen=True)
class Scenario:
    name: str
    automation_rate_key: str  # which automation rate of the opportunity template to use
    adoption_factor: float  # share of eligible volume actually processed by the automation
    cost_multiplier: float  # applied to implementation and operating costs


SCENARIOS: dict[str, Scenario] = {
    "conservative": Scenario("conservative", "low", 0.6, 1.25),
    "expected": Scenario("expected", "mid", 0.8, 1.0),
    "optimistic": Scenario("optimistic", "high", 0.95, 0.9),
}


def safe_number(value, default: float = 0.0) -> float:
    """Coerce None / NaN / inf / negative values to a safe non-negative float."""
    try:
        v = float(value)
    except (TypeError, ValueError):
        return default
    if math.isnan(v) or math.isinf(v) or v < 0:
        return default
    return v


def clamp(value: float, lo: float = 0.0, hi: float = 1.0) -> float:
    return max(lo, min(hi, value))


@dataclass
class RoiResult:
    scenario: str
    current_monthly_hours: float
    monthly_hours_saved: float
    annual_hours_released: float
    monthly_productivity_value: float
    annual_productivity_value: float
    annual_cash_savings: float
    implementation_cost: float
    monthly_operating_cost: float
    annual_operating_cost: float
    annual_net_benefit: float  # productivity value - operating cost
    annual_net_cash_benefit: float  # cash savings - operating cost
    first_year_net: float  # annual net benefit - implementation cost
    payback_months: float | None  # None = not reached (non-positive monthly net benefit)
    roi_pct: float | None  # first-year ROI; None when implementation cost is 0
    three_year_roi_pct: float | None

    def as_dict(self) -> dict:
        return {k: (round(v, 2) if isinstance(v, float) else v) for k, v in asdict(self).items()}


def current_monthly_hours(monthly_volume, minutes_per_transaction) -> float:
    return safe_number(monthly_volume) * safe_number(minutes_per_transaction) / 60.0


def payback_period_months(implementation_cost: float, monthly_net_benefit: float) -> float | None:
    impl = safe_number(implementation_cost)
    if monthly_net_benefit is None or monthly_net_benefit <= 0:
        return None if impl > 0 else 0.0
    return impl / monthly_net_benefit


def roi_percent(net_gain: float, investment: float) -> float | None:
    inv = safe_number(investment)
    if inv == 0:
        return None
    return net_gain / inv * 100.0


def calculate(
    *,
    monthly_volume,
    minutes_per_transaction,
    hourly_cost,
    automation_rate,
    implementation_cost,
    monthly_operating_cost,
    cash_realization_pct,
    scenario: str = "expected",
) -> RoiResult:
    sc = SCENARIOS[scenario]
    hours = current_monthly_hours(monthly_volume, minutes_per_transaction)
    rate = clamp(safe_number(automation_rate))
    saved = hours * rate * sc.adoption_factor
    cost_per_hour = safe_number(hourly_cost)
    monthly_value = saved * cost_per_hour
    annual_value = monthly_value * MONTHS_PER_YEAR
    cash_share = clamp(safe_number(cash_realization_pct) / 100.0)
    annual_cash = annual_value * cash_share
    impl = safe_number(implementation_cost) * sc.cost_multiplier
    opex_m = safe_number(monthly_operating_cost) * sc.cost_multiplier
    opex_y = opex_m * MONTHS_PER_YEAR
    net = annual_value - opex_y
    net_cash = annual_cash - opex_y
    first_year = net - impl
    return RoiResult(
        scenario=scenario,
        current_monthly_hours=hours,
        monthly_hours_saved=saved,
        annual_hours_released=saved * MONTHS_PER_YEAR,
        monthly_productivity_value=monthly_value,
        annual_productivity_value=annual_value,
        annual_cash_savings=annual_cash,
        implementation_cost=impl,
        monthly_operating_cost=opex_m,
        annual_operating_cost=opex_y,
        annual_net_benefit=net,
        annual_net_cash_benefit=net_cash,
        first_year_net=first_year,
        payback_months=payback_period_months(impl, net / MONTHS_PER_YEAR),
        roi_pct=roi_percent(first_year, impl),
        three_year_roi_pct=roi_percent(net * 3 - impl, impl),
    )


def aggregate(results: list[RoiResult], scenario: str) -> dict:
    """Portfolio totals for one scenario."""
    tot = {
        "scenario": scenario,
        "current_monthly_hours": 0.0,
        "monthly_hours_saved": 0.0,
        "annual_hours_released": 0.0,
        "annual_productivity_value": 0.0,
        "annual_cash_savings": 0.0,
        "implementation_cost": 0.0,
        "annual_operating_cost": 0.0,
        "annual_net_benefit": 0.0,
        "annual_net_cash_benefit": 0.0,
        "first_year_net": 0.0,
    }
    for r in results:
        for k in list(tot):
            if k != "scenario":
                tot[k] += getattr(r, k)
    tot["payback_months"] = payback_period_months(tot["implementation_cost"], tot["annual_net_benefit"] / MONTHS_PER_YEAR)
    tot["roi_pct"] = roi_percent(tot["first_year_net"], tot["implementation_cost"])
    tot["three_year_roi_pct"] = roi_percent(tot["annual_net_benefit"] * 3 - tot["implementation_cost"], tot["implementation_cost"])
    tot["fte_equivalent"] = tot["annual_hours_released"] / 1760.0  # 220 days x 8 h
    return {k: (round(v, 2) if isinstance(v, float) else v) for k, v in tot.items()}
