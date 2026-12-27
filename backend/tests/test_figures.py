"""F3, F5, T8, G9 and G10."""

from datetime import date

from app.rules.figures import Deal, funnel, open_totals, totals, won_by_month

TODAY = date(2026, 12, 26)


def values(deals):
    return {step.stage: step.value for step in funnel(deals)}


def test_open_pipeline_and_expected_revenue():
    deals = [Deal("New", 1000, 10), Deal("Proposal", 3000, 65), Deal("Won", 9000, 100), Deal("Lost", 7000, 0), Deal("New", None, 10)]
    answer = open_totals(deals)
    assert (answer.count, answer.value, answer.expected) == (3, 4000, 100 + 1950)


def test_expected_revenue_is_rounded_once_half_a_dollar_up():
    assert totals([Deal("New", 5, 10)]).expected == 1  # 0.50
    assert totals([Deal("New", 4, 10)]).expected == 0  # 0.40
    assert totals([Deal("Qualified", 10, 25)]).expected == 3  # 2.50, which Python's own round() would make 2
    # Two columns of 0.50 each show 1, and together they're 1, not 2 (G9).
    one = Deal("New", 5, 10)
    assert totals([one]).expected + totals([one]).expected == 2
    assert totals([one, one]).expected == 1


def test_no_deals():
    assert (open_totals([]).value, open_totals([]).expected) == (0, 0)
    assert values([]) == {"New": 0, "Qualified": 0, "Proposal": 0, "Negotiation": 0, "Won": 0}


def test_a_deal_counts_at_every_stage_up_to_its_own_even_skipped_ones():
    assert values([Deal("Proposal", 10, 50, past_stages=("New",))]) == {"New": 10, "Qualified": 10, "Proposal": 10, "Negotiation": 0, "Won": 0}


def test_a_deal_moved_back_counts_at_the_furthest_stage_it_reached():
    assert values([Deal("New", 10, 10, past_stages=("New", "Negotiation"))])["Negotiation"] == 10


def test_a_lost_deal_counts_up_to_the_furthest_stage_it_reached():
    assert values([Deal("Lost", 10, 0, past_stages=("New", "Qualified", "Lost"))]) == {"New": 10, "Qualified": 10, "Proposal": 0, "Negotiation": 0, "Won": 0}


def test_a_deal_added_straight_into_lost_counts_at_new():
    assert values([Deal("Lost", 10, 0, past_stages=("Lost",))]) == {"New": 10, "Qualified": 0, "Proposal": 0, "Negotiation": 0, "Won": 0}


def test_a_won_deal_counts_everywhere_even_if_it_skipped_stages():
    assert set(values([Deal("Won", 10, 100, past_stages=("Won",))]).values()) == {10}


def test_only_deals_that_are_won_now_count_at_won():
    mistaken = Deal("Proposal", 10, 50, past_stages=("Proposal", "Won", "Proposal"))
    won_then_lost = Deal("Lost", 5, 0, past_stages=("Qualified", "Won", "Lost"))
    assert values([mistaken, won_then_lost]) == {"New": 15, "Qualified": 15, "Proposal": 10, "Negotiation": 0, "Won": 0}


def test_twelve_months_with_empty_ones():
    deals = [
        Deal("Won", 100, 100, date(2026, 12, 1)),
        Deal("Won", 200, 100, date(2026, 12, 26)),
        Deal("Won", None, 100, date(2026, 11, 30)),
        Deal("Won", 50, 100, date(2026, 1, 1)),
        Deal("Won", 999, 100, date(2025, 12, 31)),  # Thirteen months ago.
        Deal("Lost", 999, 0, date(2026, 12, 2)),
        Deal("Proposal", 999, 50, date(2026, 12, 2)),
    ]
    months = won_by_month(deals, TODAY)
    assert [month.label for month in months] == ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
    assert [month.revenue for month in months] == [50] + [0] * 10 + [300]
    assert [month.count for month in months] == [1] + [0] * 9 + [1, 2]
    assert [month.so_far for month in months] == [False] * 11 + [True]


def test_months_cross_the_new_year():
    months = won_by_month([], date(2027, 2, 3))
    assert [(month.year, month.month) for month in months][:2] == [(2026, 3), (2026, 4)]
    assert (months[-1].year, months[-1].month, months[-1].so_far) == (2027, 2, True)
