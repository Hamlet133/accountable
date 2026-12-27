"""D3, D6 and D7."""

from datetime import date

import pytest

from app.rules import stages, words

TODAY = date(2026, 12, 26)


def test_usual_probabilities():
    assert [stages.probability(stage, None) for stage in stages.STAGES] == [10, 25, 50, 75, 100, 0]


def test_one_set_by_hand_is_kept_while_open():
    assert stages.probability("Proposal", 65) == 65
    assert stages.probability("Proposal", 0) == 0


def test_won_and_lost_are_fixed():
    assert stages.probability("Won", 40) == 100
    assert stages.probability("Lost", 40) == 0


@pytest.mark.parametrize(
    ("close", "late"),
    [(date(2026, 12, 27), 0), (date(2026, 12, 26), 0), (date(2026, 12, 25), 1), (date(2025, 12, 26), 365), (None, 0)],
)
def test_late_from_the_day_after_the_close_date(close, late):
    assert stages.days_late("Proposal", close, TODAY) == late


@pytest.mark.parametrize("stage", ["Won", "Lost"])
def test_closed_deals_are_never_late(stage):
    assert stages.days_late(stage, date(2026, 1, 1), TODAY) == 0


def test_words():
    assert words.short_date(date(2026, 12, 28), TODAY) == "Dec 28"
    assert words.short_date(date(2027, 1, 2), TODAY) == "Jan 2, 2027"
    assert words.money(12400) == "$12,400"
    assert (words.count(1, "day"), words.count(3, "day"), words.count(0, "day")) == ("1 day", "3 days", "0 days")
    assert (words.in_words(3), words.in_words(11)) == ("three", "11")
    assert words.listed(["A"]) == "A"
    assert words.listed(["A", "B", "C"]) == "A, B and C"
