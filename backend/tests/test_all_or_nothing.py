"""K4: a change that touches several records happens completely or not at all. And changes sent together are all kept."""

from concurrent.futures import ThreadPoolExecutor
from time import sleep

import pytest
from conftest import Api, day
from fastapi.testclient import TestClient
from sqlalchemy import event, select, update

from app.tables import deals


class Break(Exception):
    pass


def writes(engine, fail_at=None):
    """Count the statements that change something, and break on the given one."""
    seen = []

    def before(conn, cursor, statement, parameters, context, many):
        if statement.lstrip().upper().startswith(("INSERT", "UPDATE", "DELETE")):
            seen.append(statement)
            if len(seen) == fail_at:
                raise Break

    event.listen(engine, "before_cursor_execute", before)
    return seen, lambda: event.remove(engine, "before_cursor_execute", before)


def prepared(sample):
    """A deal at Proposal with a contact, follow-ups and neighbors, and one that's won."""
    organization = sample.organization()
    contact = sample.contact(organization_id=organization)
    deal = sample.deal("Open", organization, stage="Proposal", main_contact_id=contact, close_date=day(9))
    won = sample.deal("Won", organization, stage="Proposal", main_contact_id=contact, close_date=day(9))
    entry = sample.post(f"deals/{won}/move", stage="Won")["undo"]
    alone = sample.deal("Alone", organization, stage="Won", main_contact_id=sample.contact("Alone Contact"))
    sample.step("A", 1, deal_id=deal)
    sample.step("B", 1, contact_id=contact)
    return {"organization": organization, "contact": contact, "deal": deal, "won": won, "alone": alone, "entry": entry}


CHANGES = {
    "winning": lambda ids: ("POST", f"deals/{ids['deal']}/move", {"stage": "Won"}),
    "losing": lambda ids: ("POST", f"deals/{ids['won']}/move", {"stage": "Lost"}),
    "moving back": lambda ids: ("POST", f"deals/{ids['won']}/move", {"stage": "Proposal", "above": None}),
    "undo": lambda ids: ("POST", f"deals/{ids['won']}/undo", {"entry_id": ids["entry"]}),
    "adding a deal with everything": lambda ids: (
        "POST", "deals",
        {"name": "New", "stage": "Won", "new_organization": {"name": "O"}, "new_contact": {"name": "C"}, "next_step": {"follow_up": "Call", "due_on": day(1)}},
    ),
    "winning in the form": lambda ids: ("PUT", f"deals/{ids['deal']}", {"name": "Renamed", "organization_id": ids["organization"], "main_contact_id": ids["contact"], "stage": "Won"}),
    "correcting a won deal's contact": lambda ids: ("PUT", f"deals/{ids['alone']}", {"name": "Alone", "organization_id": ids["organization"], "main_contact_id": ids["contact"], "stage": "Won", "close_date": day(0)}),
    "deleting a deal": lambda ids: ("DELETE", f"deals/{ids['won']}", None),
    "deleting a contact": lambda ids: ("DELETE", f"contacts/{ids['contact']}", None),
    "clearing the sample data": lambda ids: ("POST", "sample/clear", {}),
}


@pytest.mark.parametrize("name", CHANGES)
def test_a_failure_at_any_point_leaves_nothing_changed(sample, name):
    ids = prepared(sample)
    request = CHANGES[name](ids)
    engine = sample.database.engine
    # A client that gets the answer the browser would, instead of the error itself.
    browser = Api(TestClient(sample.client.app, base_url="http://127.0.0.1", raise_server_exceptions=False))
    before, at = sample.everything(), 0
    while True:
        at += 1
        seen, stop = writes(engine, at)
        answer = browser.call(*request)
        stop()
        if len(seen) < at:
            break
        assert answer.status_code == 500 and "nothing was changed" in answer.json()["message"]
        assert sample.everything() == before, f"Something was left after breaking on: {seen[-1]}"
        assert at < 200
    assert answer.status_code < 300, answer.text
    assert at > 2, "This was meant to be a change of several records"
    assert sample.everything() != before and sample.leftovers() == []


def test_eighty_changes_sent_eight_at_a_time_are_all_kept(api):
    organization = api.organization()
    with ThreadPoolExecutor(8) as together:
        added = list(together.map(lambda number: api.deal(str(number), organization, value=number), range(80)))
    assert len(set(added)) == 80
    column = api.get("pipeline")["columns"][0]
    assert sorted(card["value"] for card in column["cards"]) == list(range(80))
    with api.database.read() as conn:
        assert sorted(conn.execute(select(deals.c.position)).scalars()) == list(range(80))


def test_changes_that_read_first_take_turns(api):
    """Adding starts with a write, and SQLite makes those queue by itself. A change that reads before it writes is
    the dangerous kind: two can read the same old value, and one of them is lost without an error."""
    deal = api.deal("Counted", api.organization(), value=0)

    def add_one(_):
        with api.database.change() as conn:
            value = conn.execute(select(deals.c.value).where(deals.c.id == deal)).scalar_one()
            sleep(0.002)  # Long enough for another change to read the same value, if it could.
            conn.execute(update(deals).where(deals.c.id == deal).values(value=value + 1))

    with ThreadPoolExecutor(8) as together:
        list(together.map(add_one, range(80)))
    assert api.get(f"deals/{deal}")["value"] == 80
