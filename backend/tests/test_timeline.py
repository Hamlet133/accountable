"""A1 to A4, R1 to R4, F6 and H3."""

from conftest import day


def titles(items):
    return [item["title"] for item in items]


def test_newest_first_with_a_plain_next_step_on_the_day_it_was_added(api):
    deal = api.deal(main_contact_id=api.contact())
    api.post("activities", deal_id=deal, type="Call", description="First call", happened_on=day(-3))
    api.step("Send the quote", 5, deal_id=deal)
    api.post("activities", deal_id=deal, type="Email", description="Sent it", happened_on=day(-1))
    timeline = api.get(f"deals/{deal}")["timeline"]
    assert titles(timeline) == ["Next step added", "Added at New", "Email to Dana Reyes", "Call with Dana Reyes"]
    assert [item["day"] for item in timeline] == [day(0), day(0), day(-1), day(-3)]
    assert timeline[0]["follow_up"]["reason"] == "Due Dec 31"
    assert timeline[0]["about"] == {"kind": "deals", "id": deal, "name": "Website", "organization": "Harbor Lane"}


def test_a_follow_up_marked_done_stays_with_the_day(api):
    deal = api.deal()
    step = api.step("Call", -1, deal_id=deal)
    assert api.get(f"deals/{deal}")["timeline"][0]["follow_up"]["overdue"]
    api.post(f"activities/{step}/done")
    assert api.get(f"deals/{deal}")["timeline"][0]["follow_up"] == {"what": "Call", "due_on": day(-1), "done": True, "overdue": False, "reason": "Done Dec 26"}


def test_who_sees_what(api):
    harbor, other = api.organization("Harbor"), api.organization("Other")
    dana, nina = api.contact("Dana Reyes", organization_id=harbor), api.contact("Nina Petrov", organization_id=other)
    website = api.deal("Website", harbor, main_contact_id=dana)
    signage = api.deal("Signage", harbor, main_contact_id=nina)  # Someone from another organization (G13).
    for what, on in {"On Dana": {"contact_id": dana}, "On Nina": {"contact_id": nina}, "On website": {"deal_id": website}, "On signage": {"deal_id": signage}}.items():
        api.post("activities", description=what, happened_on=day(-1), **on)

    def said(address):
        return {item["description"] for item in api.get(address)["timeline"] if item["description"]}

    def moved(address):
        return [item["about"]["name"] for item in api.get(address)["timeline"] if item["kind"] == "stage"]

    assert said(f"deals/{website}") == {"On website"}
    assert said(f"contacts/{dana}") == {"On Dana", "On website"}
    assert said(f"contacts/{nina}") == {"On Nina", "On signage"}
    assert said(f"organizations/{harbor}") == {"On Dana", "On website", "On signage"}
    assert said(f"organizations/{other}") == {"On Nina"}
    assert moved(f"organizations/{harbor}") == ["Signage", "Website"] and moved(f"contacts/{dana}") == ["Website"]
    # D2: when Dana moves on, the deal stays with Harbor.
    api.put(f"contacts/{dana}", name="Dana Reyes", organization_id=other)
    assert said(f"organizations/{harbor}") == {"On website", "On signage"}
    assert said(f"organizations/{other}") == {"On Nina", "On Dana"}


def test_stage_entries_cannot_be_edited_or_deleted(api):
    deal = api.deal()
    api.post(f"deals/{deal}/move", stage="Proposal")
    paths = [(route.path, method) for route in _routes(api.client.app) for method in route.methods]
    assert ("/api/deals/{id}/move", "POST") in paths
    assert not [path for path, _ in paths if "entr" in path or "history" in path]
    before = api.get(f"deals/{deal}")["history"]
    api.put(f"deals/{deal}", name="Renamed", organization_id=1, stage="Proposal")
    assert api.get(f"deals/{deal}")["history"] == before


def _routes(app):
    from fastapi.routing import APIRoute

    from app.routes import activities, contacts, dashboard, deals, organizations, sample

    routes = [route for module in (activities, contacts, dashboard, deals, organizations, sample) for route in module.router.routes]
    return [route for route in [*routes, *app.routes] if isinstance(route, APIRoute)]


def test_history_says_when_from_where_to_where_who_and_what_else(api):
    deal = api.deal(stage="Proposal", close_date=day(20), main_contact_id=api.contact())
    api.post(f"deals/{deal}/move", stage="Won")
    won, added = api.get(f"deals/{deal}")["history"]
    assert (won["title"], won["who"], won["on_date"]) == ("Moved from Proposal to Won", "You", day(0))
    assert won["changes"] == [
        {"what": "Close date", "before": "Jan 15, 2027", "after": "Dec 26", "who": "Accountable"},
        {"what": "Probability", "before": "50%", "after": "100%", "who": "Accountable"},
        {"what": "Dana Reyes's status", "before": "Lead", "after": "Customer", "who": "Accountable"},
    ]
    assert added["title"] == "Added at Proposal"


def test_the_log_keeps_both_moves_after_undo(api):
    deal = api.deal(stage="Proposal")
    entry = api.post(f"deals/{deal}/move", stage="Won")["undo"]
    api.post(f"deals/{deal}/undo", entry_id=entry)
    assert titles(api.get(f"deals/{deal}")["history"]) == ["Moved from Won to Proposal", "Moved from Proposal to Won", "Added at Proposal"]


def test_recent_activity_shows_the_latest_eight(api):
    deal = api.deal()
    for number in range(10):
        api.post("activities", deal_id=deal, description=str(number), happened_on=day(-number))
    recent = api.get("dashboard")["recent"]
    assert [item["description"] for item in recent] == ["0", None, "1", "2", "3", "4", "5", "6"]


def test_the_dashboards_answer_and_the_boards_agree(sample):
    dashboard, board, deals = sample.get("dashboard"), sample.get("pipeline"), sample.get("deals")
    assert dashboard["figures"] == board["figures"] == deals["figures"]
    assert dashboard["figures"][0]["value"] == sum(column["value"] for column in board["columns"] if column["expected"] is not None)
    assert dashboard["funnel"][-1]["value"] == next(column["value"] for column in board["columns"] if column["stage"] == "Won")
