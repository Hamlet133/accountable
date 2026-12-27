"""N1 to N8, F2 and F8, with a fixed date and given records."""

from datetime import date, timedelta
from itertools import count

from app.rules.next_steps import Deal, FollowUp, next_steps, without_next_step

TODAY = date(2026, 12, 26)
ids = count(1)


def day(offset):
    return TODAY + timedelta(days=offset)


def deal(name="Deal", value=1000, stage="Proposal", close=30, **more):
    return Deal(next(ids), name, stage, value, None if close is None else day(close), "Harbor Lane", more.get("contact", "Dana Reyes"))


def step(what, due, on=None):
    if on:
        return FollowUp(next(ids), what, day(due), deal=on)
    return FollowUp(next(ids), what, day(due), contact_id=7, contact="Amy Tran", organization="Larkspur")


def titles(items):
    return [item.title for item in items]


def test_a_deal_has_a_next_step_only_through_a_follow_up_of_its_own():
    planned, overdue, bare, won = deal("Planned"), deal("Overdue"), deal("Bare"), deal("Won", stage="Won")
    follow_ups = [step("Call", 3, planned), step("Late call", -3, overdue), step("Call Amy", 1)]
    assert without_next_step([planned, overdue, bare, won], follow_ups) == [bare]


def test_groups_and_their_order():
    deals = [deal("Bare")]
    others = [deal(str(n)) for n in range(4)]
    follow_ups = [step("Soon", 2, others[0]), step("Today", 0, others[1]), step("Old", -5, others[2]), step("Far", 8, others[3])]
    answer = next_steps(deals + others, follow_ups, TODAY)
    assert titles(answer.items) == ["Old", "Today", "Bare", "Soon", "Far"]
    assert [item.group for item in answer.items] == ["Overdue", "Today", "No next step", "Coming up", "Later"]
    assert [name for name, _ in answer.groups] == ["No next step", "Coming up"]
    assert titles(answer.later) == ["Far"]


def test_date_first_then_the_larger_deal_then_contacts_alone():
    small, large, unknown = deal(value=100), deal(value=900), deal(value=None)
    follow_ups = [step("Contact", -1), step("Unknown", -1, unknown), step("Small", -1, small), step("Large", -1, large), step("Oldest", -2)]
    assert titles(next_steps([small, large, unknown], follow_ups, TODAY).items) == ["Oldest", "Large", "Small", "Unknown", "Contact"]


def test_deals_without_a_next_step_go_by_value():
    deals = [deal("S", 1), deal("None", None), deal("L", 3), deal("M", 2)]
    assert titles(next_steps(deals, [], TODAY).items) == ["L", "M", "S", "None"]


def test_seven_days_is_coming_up_and_eight_is_later():
    answer = next_steps([], [step("Week", 7), step("More", 8)], TODAY)
    assert [item.group for item in answer.items] == ["Coming up", "Later"]
    assert titles(answer.later) == ["More"]


def test_reasons():
    late = deal(close=-5)
    follow_ups = [step("a", -3), step("b", -1), step("c", 0, late), step("d", 1), step("e", 2), step("f", 7)]
    answer = next_steps([late, deal("Bare", close=-1), deal("No date", close=None, value=1)], follow_ups, TODAY)
    assert [(item.reason, item.late) for item in answer.items] == [
        ("Overdue by 3 days", None),
        ("Overdue by 1 day", None),
        ("Due today", "Deal is 5 days past its close date"),
        ("No next step", "Deal is 1 day past its close date"),
        ("No next step", None),
        ("Due tomorrow", None),
        ("Due Dec 28", None),
        ("Due Jan 2, 2027", None),
    ]
    assert [item.days for item in answer.items] == [-3, -1, 0, None, None, 1, 2, 7]


def test_a_follow_up_on_a_won_deal_is_listed_but_never_late():
    won = deal("Won", stage="Won", close=-5)
    assert [(item.title, item.late) for item in next_steps([won], [step("Start", 0, won)], TODAY).items] == [("Start", None)]


def test_an_item_says_who_and_which_deal():
    item = next_steps([one := deal("Website", 18000)], [step("Send", 0, one)], TODAY).first
    assert (item.contact, item.organization, item.deal, item.value, item.deal_id, item.contact_id) == ("Dana Reyes", "Harbor Lane", "Website", 18000, one.id, None)
    item = next_steps([], [step("Thank Amy", 0)], TODAY).first
    assert (item.contact, item.organization, item.deal, item.value, item.deal_id, item.contact_id) == ("Amy Tran", "Larkspur", None, None, None, 7)


def test_the_first_item_and_the_three_beside_it():
    follow_ups = [step(str(n), n - 4) for n in range(5)]  # Four overdue and one today.
    answer = next_steps([deal("Bare")], follow_ups, TODAY)
    assert (answer.first.title, answer.first.number) == ("0", 1)
    assert [(item.title, item.number) for item in answer.beside] == [("1", 2), ("2", 3), ("3", 4)]
    # The rest of what's urgent comes first below, under its group's name.
    assert [(name, titles(items)) for name, items in answer.groups] == [("Today", ["4"]), ("No next step", ["Bare"])]


def test_no_item_appears_twice():
    deals = [deal(f"Bare {n}") for n in range(3)]
    answer = next_steps(deals, [step(str(n), n - 4) for n in range(16)], TODAY)
    shown = [answer.first, *answer.beside, *(item for _, items in answer.groups for item in items), *answer.later]
    keys = [(item.activity_id, item.deal_id) for item in shown]
    assert len(keys) == len(set(keys)) == len(answer.items) == 19


def test_only_urgent_items_stand_beside_the_first():
    answer = next_steps([deal("A", 2), deal("B", 1)], [step("Soon", 1)], TODAY)
    assert (answer.first.title, answer.beside) == ("A", [])
    assert [(name, titles(items)) for name, items in answer.groups] == [("No next step", ["B"]), ("Coming up", ["Soon"])]


def test_something_coming_up_is_first_when_nothing_else_is():
    answer = next_steps([], [step("Soon", 5)], TODAY)
    assert (answer.first.title, answer.first.reason) == ("Soon", "Due Dec 31")
    assert answer.groups == [] and answer.upcoming is None


def test_nothing_to_do_shows_the_next_one_coming_up():
    answer = next_steps([], [step("Further", 40), step("Far", 20)], TODAY)
    assert answer.first is None and answer.beside == []
    assert answer.upcoming.title == "Far"
    assert titles(answer.later) == ["Far", "Further"]
    empty = next_steps([], [], TODAY)
    assert (empty.first, empty.upcoming, empty.items, empty.sunburst, empty.largest) == (None, None, [], [], 0)


def test_summary():
    def say(overdue, today, bare=0):
        steps = [step("x", -1) for _ in range(overdue)] + [step("x", 0) for _ in range(today)]
        return next_steps([deal() for _ in range(bare)], steps, TODAY).summary

    assert say(2, 2) == "Two things are overdue, and two are due today."
    assert say(1, 1) == "One thing is overdue, and one is due today."
    assert say(3, 0) == "Three things are overdue, and nothing is due today."
    assert say(0, 1) == "One thing is due today, and nothing is overdue."
    assert say(0, 0, 1) == "Nothing is due today, and one deal has no next step."
    assert say(0, 0) == "Nothing is overdue or due today."
    assert say(12, 11) == "12 things are overdue, and 11 are due today."


def test_the_sunburst_holds_the_first_24_soonest_first_then_deals_without_a_step():
    deals = [deal(f"Bare {n}", n) for n in range(3)]
    follow_ups = [step(str(n), n - 2) for n in range(30)]
    answer = next_steps(deals, follow_ups, TODAY)
    assert len(answer.sunburst) == 24 and len(answer.items) == 33
    # In the list, the three deals come before what's coming up, so they're among the 24. They're drawn last.
    assert titles(answer.sunburst) == [str(n) for n in range(21)] + ["Bare 2", "Bare 1", "Bare 0"]
    assert [item.number for item in answer.sunburst[:4]] == [1, 2, 3, None]


def test_the_first_item_is_numbered_in_the_sunburst_even_without_a_line():
    answer = next_steps([deal("Bare")], [step("Soon", 2)], TODAY)
    assert [(item.title, item.number) for item in answer.sunburst] == [("Soon", None), ("Bare", 1)]


def test_dots_are_compared_with_the_largest_open_deal():
    won = deal("Won", 90000, stage="Won")
    answer = next_steps([deal(value=500), deal(value=None), won], [step("Start", 1, won)], TODAY)
    assert answer.largest == 500
