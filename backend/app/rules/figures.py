"""Totals, expected revenue, the funnel and the months (F3, F5, T8, G9, G10). Money is whole dollars throughout."""

from dataclasses import dataclass
from datetime import date

from app.rules import stages
from app.rules.words import MONTHS

FUNNEL = stages.OPEN + (stages.WON,)
MONTHS_SHOWN = 12


@dataclass(frozen=True)
class Deal:
    stage: str
    value: int | None
    probability: int
    close_date: date | None = None
    past_stages: tuple[str, ...] = ()
    """Every stage it was ever in, for the funnel."""


@dataclass(frozen=True)
class Totals:
    count: int
    value: int
    expected: int


def totals(deals: list[Deal]) -> Totals:
    """F3, G9: added up exactly, then rounded once, half a dollar up."""
    hundredths = sum((deal.value or 0) * deal.probability for deal in deals)
    return Totals(len(deals), sum(deal.value or 0 for deal in deals), (hundredths + 50) // 100)


def open_totals(deals: list[Deal]) -> Totals:
    return totals([deal for deal in deals if stages.is_open(deal.stage)])


def _reached(deal: Deal) -> int:
    """F5: how far along the funnel a deal counts."""
    if deal.stage == stages.WON:
        return FUNNEL.index(stages.WON)
    been = [stages.OPEN.index(stage) for stage in (*deal.past_stages, deal.stage) if stages.is_open(stage)]
    return max(been, default=0)


@dataclass(frozen=True)
class Step:
    stage: str
    value: int
    count: int


def funnel(deals: list[Deal]) -> list[Step]:
    reached = [(_reached(deal), deal.value or 0) for deal in deals]
    return [
        Step(stage, sum(value for far, value in reached if far >= place), sum(far >= place for far, _ in reached))
        for place, stage in enumerate(FUNNEL)
    ]


@dataclass(frozen=True)
class Month:
    year: int
    month: int
    label: str
    revenue: int
    count: int
    so_far: bool


def won_by_month(deals: list[Deal], today: date) -> list[Month]:
    """T8: the last 12 months, the current one included, by close date."""
    won = [deal for deal in deals if deal.stage == stages.WON and deal.close_date]
    this_month = today.year * 12 + today.month - 1
    answer = []
    for number in range(this_month - MONTHS_SHOWN + 1, this_month + 1):
        year, month = number // 12, number % 12 + 1
        inside = [deal for deal in won if (deal.close_date.year, deal.close_date.month) == (year, month)]
        answer.append(
            Month(year, month, MONTHS[month - 1], sum(deal.value or 0 for deal in inside), len(inside), number == this_month)
        )
    return answer
