"""S3 to S6 and G7."""

from datetime import date, timedelta

import pytest
from conftest import TODAY, day
from fastapi.testclient import TestClient

from app.main import create_app
from app.rules import figures, moves, stages
from app.rules.next_steps import Deal, FollowUp, next_steps
from app.sample.fill import build
from app.tables import activities, contacts, deals, organizations, stage_entries


def every_day_of_two_years():
    first = date(2027, 1, 1)  # 2028 is a leap year.
    return [first + timedelta(days=number) for number in range((date(2029, 1, 1) - first).days)]


def check(today: date) -> None:
    data = build(today)
    people = {row["id"]: row for row in data[contacts]}
    sales = {
        row["id"]: Deal(row["id"], row["name"], row["stage"], row["value"], row["close_date"], "x") for row in data[deals]
    }
    to_do = [
        FollowUp(number, row["follow_up"], row["due_on"], sales.get(row["deal_id"]), row["contact_id"])
        for number, row in enumerate(data[activities]) if row["follow_up"] and not row["done_on"]
    ]
    # S4: what the first dashboard shows.
    items = next_steps(list(sales.values()), to_do, today).items
    groups = [item.group for item in items]
    assert groups.count("Overdue") in (2, 3)
    assert groups.count("Today") == 2
    assert groups.count("No next step") in (2, 3)
    assert groups.count("Coming up") >= 3 and groups.count("Later") >= 2
    assert 2 <= sum(stages.days_late(deal.stage, deal.close_date, today) > 0 for deal in sales.values()) <= 5
    months = figures.won_by_month([figures.Deal(row["stage"], row["value"], row["probability"], row["close_date"]) for row in data[deals]], today)
    assert sum(month.count > 0 for month in months) >= 9, f"Wins in too few months on {today}"

    # Every deal's log agrees with its stage, and nothing has happened yet that's still to come.
    last = {}
    for row in data[stage_entries]:
        assert row["from_stage"] == last.get(row["deal_id"])
        last[row["deal_id"]] = row["to_stage"]
        assert row["on_date"] < today
    assert last == {row["id"]: row["stage"] for row in data[deals]}
    for row in data[deals]:
        moves.check_close_date(row["stage"], row["close_date"], today)
    for row in data[activities]:
        assert row["happened_on"] is None or row["happened_on"] < today
        assert row["created_on"] >= (people[row["contact_id"]] if row["contact_id"] else next(d for d in data[deals] if d["id"] == row["deal_id"]))["created_on"]


def test_the_first_dashboard_looks_right_on_any_day():
    for today in every_day_of_two_years():
        check(today)


def test_what_the_sample_data_holds():
    data = build(TODAY)
    assert len(data[organizations]) == 12 and len({row["industry"] for row in data[organizations]}) >= 6
    assert len(data[contacts]) == 25 and {row["status"] for row in data[contacts]} == {"Lead", "Qualified", "Customer"}
    assert 28 <= len(data[deals]) <= 34 and {row["stage"] for row in data[deals]} == set(stages.STAGES)
    assert 55 <= len(data[activities]) <= 65
    assert all(2000 <= row["value"] <= 50000 for row in data[deals])
    assert all(row["email"].endswith("@example.com") for row in data[contacts])
    assert all(row["website"].endswith(".example.com") for row in data[organizations])
    assert all("555-01" in row["phone"] for row in data[contacts])
    assert len({row["phone"] for row in data[contacts]}) == 25


def test_a_new_database_is_filled_and_moving_a_sample_deal_back_works(sample):
    assert sample.get("sample")["count"] > 100
    won = next(row for row in sample.get("deals")["rows"] if row["organization"]["name"] == "Harbor Lane Dental" and row["name"].startswith("IT support"))
    sample.post(f"deals/{won['id']}/move", stage="Negotiation")
    assert sample.get(f"deals/{won['id']}")["close_date"] is not None


# Clearing (S5)


def test_clearing_leaves_every_section_empty(sample):
    question = sample.get("sample")
    assert question["message"].startswith(f"{question['count']} sample records will go")
    assert sample.post("sample/clear")["message"].startswith(f"Cleared {question['count']} sample records.")
    everything = sample.everything()
    assert [table for table, rows in everything.items() if rows] == ["settings"]
    assert sample.get("sample") == {"count": 0, "going": 0, "staying": [], "listed": False, "message": ""}


def test_a_cleared_database_stays_clear_after_a_restart(database):
    for time in range(3):
        with TestClient(create_app(database), base_url="http://127.0.0.1") as client:
            headers = {"X-Today": TODAY.isoformat()}
            rows = client.get("/api/deals", headers=headers).json()["rows"]
            assert bool(rows) == (time == 0)
            if time == 0:
                client.post("/api/sample/clear", headers=headers)


def test_clearing_keeps_the_salespersons_own_records_and_what_they_need(sample):
    rows = {row["name"]: row for row in sample.get("organizations")["rows"]}
    people = {row["name"]: row for row in sample.get("contacts")["rows"]}
    mine = sample.contact("My contact", organization_id=rows["Juniper Interiors"]["id"])
    deal = sample.post("deals", name="My deal", organization_id=rows["Harbor Lane Dental"]["id"], main_contact_id=people["Owen Castillo"]["id"])["id"]
    kayak_deal = next(row for row in sample.get("deals")["rows"] if row["name"] == "IT support retainer")
    step = sample.step("My step", 2, deal_id=kayak_deal["id"])

    question = sample.get("sample")
    staying = {(record["kind"], record["name"]) for record in question["staying"]}
    assert staying == {
        ("organization", "Harbor Lane Dental"), ("contact", "Owen Castillo"), ("organization", "Juniper Interiors"),
        # My step needs its deal, and that deal needs its organization and its contact.
        ("deal", "IT support retainer"), ("organization", "Tidewater Kayaks"), ("contact", "Leo Brandt"),
    }
    # Too many for one sentence, so the screen lists them under it.
    assert question["listed"] and question["message"].endswith("These 6 sample records stay too, because your own records need them:")

    sample.post("sample/clear")
    assert {row["name"] for row in sample.get("organizations")["rows"]} == {"Harbor Lane Dental", "Juniper Interiors", "Tidewater Kayaks"}
    assert {row["name"] for row in sample.get("contacts")["rows"]} == {"My contact", "Owen Castillo", "Leo Brandt"}
    assert {row["id"] for row in sample.get("deals")["rows"]} == {deal, kayak_deal["id"]}
    kept = sample.get(f"deals/{kayak_deal['id']}")
    assert [item["id"] for item in kept["timeline"] if item["kind"] == "activity"] == [step] and kept["history"]
    assert sample.get(f"contacts/{mine}")["organization"]["name"] == "Juniper Interiors"
    assert sample.leftovers() == []
    # G7: what stayed no longer counts as sample, so the offer goes away.
    assert sample.get("sample")["count"] == 0
    # Leo is a customer through a sample deal that's gone, so a mistaken win doesn't take that away.
    entry = sample.post(f"deals/{kayak_deal['id']}/move", stage="Won")["undo"]
    sample.post(f"deals/{kayak_deal['id']}/undo", entry_id=entry)
    assert sample.get(f"contacts/{kept['contact']['id']}")["status"] == "Customer"


def test_a_sample_record_that_was_edited_still_goes(sample):
    row = sample.get("organizations")["rows"][0]
    sample.put(f"organizations/{row['id']}", name="Renamed")
    assert "including any you've edited" in sample.get("sample")["message"]
    sample.post("sample/clear")
    assert sample.get("organizations")["rows"] == []


def test_nothing_is_cleared_when_the_copy_fails(sample, monkeypatch):
    def broken(path):
        raise OSError("The disk is full")

    monkeypatch.setattr("app.copies.keep_copy", broken)
    before = sample.everything()
    with pytest.raises(OSError):
        sample.call("POST", "sample/clear")
    assert sample.everything() == before


def test_own_records_only_need_no_clearing(api):
    api.step("Mine", 1, contact_id=api.contact())
    assert api.get("sample")["count"] == 0
    assert api.get("dashboard")["first"]["due_on"] == day(1)
