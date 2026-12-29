"""Adding, editing and deleting each kind of record; places on the board; what each deletion does and says (T4, T7)."""

import pytest
from conftest import day


def names(rows):
    return [row["name"] for row in rows]


# Adding and editing


def test_every_request_that_needs_a_date_says_which(api):
    assert api.client.get("/api/dashboard").status_code == 400
    assert api.client.get("/api/dashboard", headers={"X-Today": "yesterday"}).status_code == 400
    assert "today" in api.client.get("/api/deals").json()["message"]


def test_an_organization(api):
    id = api.organization("  Harbor Lane  ", website="harborlane.example.com", industry="", notes=None)
    page = api.get(f"organizations/{id}")
    assert (page["name"], page["industry"], page["website_link"]) == ("Harbor Lane", None, "https://harborlane.example.com")
    api.put(f"organizations/{id}", name="Harbor Lane Dental", industry="Dental care")
    page = api.get(f"organizations/{id}")
    assert (page["name"], page["industry"], page["website"]) == ("Harbor Lane Dental", "Dental care", None)


@pytest.mark.parametrize(
    ("website", "link"),
    [
        ("example.com", "https://example.com"),
        ("http://example.com/a?b=c", "http://example.com/a?b=c"),
        ("https://example.com:8080", "https://example.com:8080"),
        ("javascript:alert(1)", None),
        ("javascript://example.com/%0aalert(1)", None),
        ("data:text/html,<script>alert(1)</script>", None),
        ("file:///c:/windows", None),
        ("ftp://example.com", None),
        ("example.com@evil.example.org", None),
        ("not a website", None),
        ("https://", None),
    ],
)
def test_only_web_addresses_become_links(api, website, link):
    page = api.get(f"organizations/{api.organization(website=website)}")
    assert (page["website"], page["website_link"]) == (website, link)


def test_a_contact(api):
    organization = api.organization()
    id = api.contact(email="dana@example.com", organization_id=organization)
    assert api.get(f"contacts/{id}")["status"] == "Lead"
    api.put(f"contacts/{id}", name="Dana R.", status="Qualified")
    page = api.get(f"contacts/{id}")
    assert (page["name"], page["status"], page["email"], page["organization"]) == ("Dana R.", "Qualified", None, None)


def test_a_deal_starts_with_sensible_values(api):
    deal = api.get(f"deals/{api.deal()}")
    assert (deal["stage"], deal["probability"], deal["value"], deal["close_date"], deal["contact"]) == ("New", 10, None, None, None)
    assert deal["late"] is None and deal["no_next_step"]
    assert [entry["title"] for entry in deal["history"]] == ["Added at New"]


def test_a_deal_can_add_its_organization_contact_and_next_step(api):
    id = api.post(
        "deals", name="Website", stage="Proposal", value=18000, new_organization={"name": "Harbor Lane"}, new_contact={"name": "Dana Reyes"},
        next_step={"follow_up": "Send the quote", "due_on": day(3)},
    )["id"]
    deal = api.get(f"deals/{id}")
    assert (deal["organization"]["name"], deal["contact"]["name"], deal["next_step"]["what"]) == ("Harbor Lane", "Dana Reyes", "Send the quote")
    assert api.get(f"contacts/{deal['contact']['id']}")["organization"]["name"] == "Harbor Lane"


def test_what_is_wrong_is_said_beside_its_field(api):
    organization = api.organization()
    cases = [
        ("organizations", {"name": "  "}, "name"),
        ("contacts", {"name": "Dana", "email": "dana"}, "email"),
        ("contacts", {"name": "Dana", "status": "Boss"}, "status"),
        ("contacts", {"name": "Dana", "organization_id": 999}, "organization_id"),
        ("deals", {"name": "Website"}, "organization_id"),
        ("deals", {"name": "Website", "organization_id": organization, "value": -1}, "value"),
        ("deals", {"name": "Website", "organization_id": organization, "value": 10.5}, "value"),
        ("deals", {"name": "Website", "organization_id": organization, "probability": 101}, "probability"),
        ("deals", {"name": "Website", "organization_id": organization, "close_date": "soon"}, "close_date"),
        ("deals", {"name": "Website", "organization_id": organization, "stage": "Won", "close_date": day(1)}, "close_date"),
        ("deals", {"name": "Website", "organization_id": organization, "main_contact_id": 999}, "main_contact_id"),
        ("deals", {"name": "Website", "new_organization": {"name": ""}}, "new_organization.name"),
    ]
    before = api.everything()
    for address, body, field in cases:
        answer = api.refused("POST", address, **body)
        assert field in answer["fields"], (body, answer)
        assert answer["message"].endswith(".")
    assert api.everything() == before


def test_a_probability_set_by_hand_is_kept_until_the_stage_changes(api):
    organization = api.organization()
    id = api.deal(organization=organization, stage="Proposal", probability=65)
    same = {"name": "Website", "organization_id": organization, "stage": "Proposal"}
    api.put(f"deals/{id}", **same, probability=65, value=100)
    assert api.get(f"deals/{id}")["probability"] == 65
    api.post(f"deals/{id}/move", stage="Negotiation")
    assert api.get(f"deals/{id}")["probability"] == 75
    api.put(f"deals/{id}", **same, probability=40)  # Typed together with the new stage.
    assert api.get(f"deals/{id}")["probability"] == 40
    api.put(f"deals/{id}", **{**same, "stage": "Won"}, probability=20)
    assert api.get(f"deals/{id}")["probability"] == 100


def test_records_that_are_gone_say_so(api):
    for address in ("organizations/9", "contacts/9", "deals/9", "deals/9/deletion"):
        assert "isn't here any more" in api.refused("GET", address, 404)["message"]
    assert "isn't here any more" in api.refused("POST", "activities/9/done", 404)["message"]


# Moving through the API


def test_the_stage_changed_in_the_form_is_the_same_move(api):
    organization, contact = api.organization(), api.contact()
    fields = {"name": "Website", "organization_id": organization, "main_contact_id": contact, "close_date": day(20)}
    id = api.post("deals", **fields)["id"]
    answer = api.put(f"deals/{id}", **{**fields, "stage": "Won"})
    assert answer["message"] == "Won. Close date set to today. Dana is now a customer."
    assert answer["undo"] and answer["offers"][0]["what"] == "Agree the first step with Dana"
    assert api.post(f"deals/{id}/undo", entry_id=answer["undo"])["message"].startswith("Undone.")
    deal = api.get(f"deals/{id}")
    assert (deal["stage"], deal["close_date"], api.get(f"contacts/{contact}")["status"]) == ("New", day(20), "Lead")
    answer = api.put(f"deals/{id}", **{**fields, "stage": "Lost", "close_date": day(-4)})
    assert api.get(f"deals/{id}")["close_date"] == day(-4)


def test_a_close_date_emptied_together_with_the_stage_is_emptied(api):
    organization = api.organization()
    id = api.deal(organization=organization, close_date=day(20))
    fields = {"name": "Website", "organization_id": organization, "stage": "Qualified"}
    api.put(f"deals/{id}", **fields, close_date=None)
    assert api.get(f"deals/{id}")["close_date"] is None
    api.put(f"deals/{id}", **fields, close_date=day(20))
    api.post(f"deals/{id}/move", stage="Won")
    api.put(f"deals/{id}", **fields, close_date=None)
    assert api.get(f"deals/{id}")["close_date"] is None


def test_undo_of_lost_with_another_contact_makes_them_the_customer(api):
    """G12. The history says what changed for people, and nothing about the bookkeeping behind it."""
    organization, dana, nina = api.organization(), api.contact(status="Customer"), api.contact("Nina Petrov")
    id = api.deal(organization=organization, main_contact_id=dana)
    api.post(f"deals/{id}/move", stage="Won")
    lost = api.put(f"deals/{id}", name="Website", organization_id=organization, stage="Lost", close_date=day(0), main_contact_id=nina)
    assert api.post(f"deals/{id}/undo", entry_id=lost["undo"])["message"] == "Undone. Back in Won. Nina is now a customer."
    assert api.get(f"contacts/{nina}")["status"] == "Customer"
    assert [change["what"] for change in api.get(f"deals/{id}")["history"][1]["changes"]] == ["Probability"]


def test_a_closed_deals_date_cannot_be_emptied(api):
    organization = api.organization()
    id = api.deal(organization=organization, stage="Won")
    answer = api.refused("PUT", f"deals/{id}", name="Website", organization_id=organization, stage="Won")
    assert "needs its close date" in answer["fields"]["close_date"]


def test_undo_only_the_latest_move(api):
    id = api.deal()
    won = api.post(f"deals/{id}/move", stage="Won")["undo"]
    api.post(f"deals/{id}/move", stage="Proposal")
    assert "moved again" in api.refused("POST", f"deals/{id}/undo", 409, entry_id=won)["message"]


def test_moving_back_days_later_through_the_api(api):
    contact = api.contact()
    id = api.deal(main_contact_id=contact, close_date=day(9), stage="Negotiation")
    api.post(f"deals/{id}/move", stage="Won")
    from datetime import timedelta

    api.today += timedelta(days=1)
    api.post(f"deals/{id}/move", stage="Negotiation")
    assert (api.get(f"deals/{id}")["close_date"], api.get(f"contacts/{contact}")["status"]) == (day(9), "Lead")


def test_a_status_changed_by_hand_stays_when_moving_back(api):
    contact = api.contact()
    id = api.deal(main_contact_id=contact)
    api.post(f"deals/{id}/move", stage="Won")
    api.put(f"contacts/{contact}", name="Dana Reyes", status="Customer", phone="1")  # Saved without a change to the status.
    api.post(f"deals/{id}/move", stage="New")
    assert api.get(f"contacts/{contact}")["status"] == "Lead"
    api.post(f"deals/{id}/move", stage="Won")
    api.put(f"contacts/{contact}", name="Dana Reyes", status="Qualified")
    api.post(f"deals/{id}/move", stage="New")
    assert api.get(f"contacts/{contact}")["status"] == "Qualified"


def test_correcting_the_contact_of_a_won_deal(api):
    """G12, in the deal's form."""
    dana, nina = api.contact(), api.contact("Nina Petrov", status="Qualified")
    organization = api.organization()
    id = api.deal(organization=organization, main_contact_id=dana)
    api.post(f"deals/{id}/move", stage="Won")

    def status(*people):
        return [api.get(f"contacts/{person}")["status"] for person in people]

    fields = {"name": "Website", "organization_id": organization, "stage": "Won", "close_date": day(0)}
    assert api.put(f"deals/{id}", **fields, main_contact_id=dana)["message"] == "Saved."
    assert status(dana, nina) == ["Customer", "Qualified"]
    assert api.put(f"deals/{id}", **fields, main_contact_id=nina)["message"] == "Saved. Dana is a lead again. Nina is now a customer."
    assert status(dana, nina) == ["Lead", "Customer"]
    answer = api.put(f"deals/{id}", **{**fields, "stage": "New", "main_contact_id": dana})
    assert answer["message"] == "Moved back to New. Close date is now empty. Nina is qualified again."
    assert status(dana, nina) == ["Lead", "Qualified"]


def test_a_customer_of_another_won_deal_stays_one(api):
    """W4 and G12, whether a deal's contact is corrected or the deal moves back."""
    dana, nina, organization = api.contact(), api.contact("Nina Petrov"), api.organization()
    first, second, third = (api.deal(name, organization, main_contact_id=dana, stage="Won") for name in ("First", "Second", "Third"))
    fields = {"name": "First", "organization_id": organization, "stage": "Won", "close_date": day(0)}
    assert api.put(f"deals/{first}", **fields, main_contact_id=nina)["message"] == "Saved. Nina is now a customer."
    api.post(f"deals/{second}/move", stage="New")
    assert api.get(f"contacts/{dana}")["status"] == "Customer"
    api.post(f"deals/{third}/move", stage="New")
    assert api.get(f"contacts/{dana}")["status"] == "Lead"


def test_deleting_the_deal_that_made_a_customer_keeps_them_one(api):
    """G12, also after another deal of theirs is won by mistake."""
    contact = api.contact()
    first, second = api.deal("First", main_contact_id=contact), api.deal("Second", main_contact_id=contact)
    api.post(f"deals/{first}/move", stage="Won")
    api.delete(f"deals/{first}")
    api.post(f"deals/{second}/move", stage="Won")
    api.post(f"deals/{second}/move", stage="New")
    assert api.get(f"contacts/{contact}")["status"] == "Customer"


def test_a_deleted_sale_still_counts_when_their_other_win_is_moved_back(api):
    """G12."""
    contact = api.contact()
    first, second = (api.deal(name, main_contact_id=contact, stage="Won") for name in ("First", "Second"))
    api.delete(f"deals/{first}")
    api.post(f"deals/{second}/move", stage="New")
    assert api.get(f"contacts/{contact}")["status"] == "Customer"


# Places on the board (P3, P5, P6)


def column(api, stage="New"):
    return next(names(c["cards"]) for c in api.get("pipeline")["columns"] if c["stage"] == stage)


def test_places(api):
    organization = api.organization()
    ids = {name: api.deal(name, organization) for name in "ABCD"}
    assert column(api) == ["D", "C", "B", "A"]  # A new deal goes to the top.
    api.post(f"deals/{ids['A']}/move", stage="New", above=ids["C"])
    assert column(api) == ["D", "A", "C", "B"]
    answer = api.post(f"deals/{ids['D']}/move", stage="New", above=None)
    assert column(api) == ["A", "C", "B", "D"]
    assert answer["message"] is None and len(api.get(f"deals/{ids['D']}")["history"]) == 1
    api.post(f"deals/{ids['C']}/move", stage="Proposal", above=None)
    api.post(f"deals/{ids['B']}/move", stage="Proposal", above=ids["C"])
    api.post(f"deals/{ids['D']}/move", stage="Proposal")  # No place given: the top.
    assert (column(api), column(api, "Proposal")) == (["A"], ["D", "B", "C"])
    # Above a card that has left the column: the bottom.
    api.post(f"deals/{ids['A']}/move", stage="Proposal", above=999)
    assert column(api, "Proposal") == ["D", "B", "C", "A"]


def test_undo_puts_the_card_back_in_its_place(api):
    organization = api.organization()
    ids = {name: api.deal(name, organization) for name in "ABC"}
    answer = api.post(f"deals/{ids['B']}/move", stage="Won", above=None)
    api.post(f"deals/{ids['B']}/undo", entry_id=answer["undo"])
    assert column(api) == ["C", "B", "A"]


def test_the_board_answers_with_its_figures(api):
    organization = api.organization()
    id = api.deal("A", organization, value=1000)
    api.deal("B", organization, value=500, stage="Proposal")
    board = api.post(f"deals/{id}/move", stage="Proposal")["pipeline"]
    assert [figure["value"] for figure in board["figures"]] == [1500, 750]
    proposal = next(c for c in board["columns"] if c["stage"] == "Proposal")
    assert (proposal["count"], proposal["value"], proposal["expected"]) == (2, 1500, 750)
    won = next(c for c in board["columns"] if c["stage"] == "Won")
    assert (won["count"], won["value"], won["expected"]) == (0, 0, None)


# Activities and follow-ups


def test_an_activity_needs_something(api):
    deal = api.deal()
    cases = [
        ({"deal_id": deal}, "description"),
        ({"deal_id": deal, "description": "Talked"}, "happened_on"),
        ({"deal_id": deal, "description": "Talked", "happened_on": day(1)}, "happened_on"),
        ({"deal_id": deal, "follow_up": "Call"}, "due_on"),
        ({"deal_id": deal, "due_on": day(1), "description": "Talked", "happened_on": day(0)}, "follow_up"),
    ]
    for body, field in cases:
        assert list(api.refused("POST", "activities", **body)["fields"]) == [field]
    contact = api.contact()
    api.refused("POST", "activities", follow_up="Call", due_on=day(1))
    api.refused("POST", "activities", follow_up="Call", due_on=day(1), deal_id=deal, contact_id=contact)


def test_done_not_done_and_a_new_date(api):
    deal = api.deal()
    step = api.step("Call Dana", -2, deal_id=deal)
    assert api.post(f"activities/{step}/done") == {"message": "Marked done.", "deal_id": deal, "contact_id": None}
    api.today = api.today.replace(day=28)
    api.post(f"activities/{step}/done")  # A second click doesn't change the day it was done.
    assert api.get(f"deals/{deal}")["timeline"][0]["follow_up"]["reason"] == "Done Dec 26"
    assert api.get(f"deals/{deal}")["no_next_step"]
    api.post(f"activities/{step}/not-done")
    assert api.post(f"activities/{step}/date", due_on=day(9)) == {"message": "Date changed to Jan 4, 2027."}
    assert api.get(f"deals/{deal}")["next_step"]["due_on"] == day(9)


def test_losing_offers_to_mark_everything_done(api):
    deal = api.deal()
    api.step("A", 1, deal_id=deal)
    api.step("B", 2, deal_id=deal)
    answer = api.post(f"deals/{deal}/move", stage="Lost")
    assert answer["offers"][0]["kind"] == "mark_done"
    assert len(api.get("dashboard")["groups"]) + 1 == 2 and api.get("dashboard")["first"]["title"] == "A"
    assert api.post(f"deals/{deal}/follow-ups/done")["message"] == "Marked 2 follow-ups done."
    assert api.get("dashboard")["first"] is None


def test_marking_everything_done_keeps_the_day_of_what_was_done_before(api):
    """A4, W5."""
    deal = api.deal()
    early = api.step("Early", 1, deal_id=deal)
    api.step("Late", 2, deal_id=deal)
    api.post(f"activities/{early}/done")
    api.today = api.today.replace(day=28)
    assert api.post(f"deals/{deal}/follow-ups/done")["message"] == "Marked 1 follow-up done."
    page = api.get(f"deals/{deal}")
    steps = {entry["follow_up"]["what"]: entry["follow_up"]["reason"] for entry in page["timeline"] if entry.get("follow_up")}
    assert steps == {"Early": "Done Dec 26", "Late": "Done Dec 28"}
    assert page["next_steps"] == []


def test_editing_an_activity_keeps_its_follow_up_done(api):
    """A4. Only taking the follow-up away forgets it."""
    deal = api.deal()
    step = api.step("Call Dana", 0, deal_id=deal)
    api.post(f"activities/{step}/done")
    api.put(f"activities/{step}", follow_up="Call Dana back", due_on=day(0))
    follow_up = api.get(f"deals/{deal}")["timeline"][0]["follow_up"]
    assert (follow_up["what"], follow_up["reason"]) == ("Call Dana back", "Done Dec 26")


def test_an_organizations_open_deals_leave_out_closed_ones(api):
    """T3."""
    organization = api.organization()
    for stage, value in (("New", 1000), ("Negotiation", 500), ("Won", 7000), ("Lost", 9000)):
        api.deal(stage, organization, stage=stage, value=value)
    row = api.get("organizations")["rows"][0]
    assert (row["open_deals"], row["open_value"]) == (2, 1500)


# Deleting (T7)


def test_an_organization_with_deals_cannot_be_deleted(api):
    organization = api.organization()
    deal = api.deal("Website", organization, stage="Won")
    answer = api.get(f"organizations/{organization}/deletion")
    assert (answer["allowed"], answer["deals"]) == (False, [{"id": deal, "name": "Website"}])
    assert "It has 1 deal." in answer["message"]
    api.refused("DELETE", f"organizations/{organization}", 409)
    assert api.get(f"organizations/{organization}")["name"] == "Harbor Lane"


def test_an_organization_without_deals(api):
    organization = api.organization()
    contact = api.contact(organization_id=organization)
    assert "Its 1 contact stays, without an organization." in api.get(f"organizations/{organization}/deletion")["message"]
    api.delete(f"organizations/{organization}")
    assert api.get(f"contacts/{contact}")["organization"] is None
    assert api.leftovers() == []


def test_a_contact(api):  # noqa: F811
    contact = api.contact()
    deal = api.deal(main_contact_id=contact)
    api.step(contact_id=contact)
    api.post(f"deals/{deal}/move", stage="Won")
    message = api.get(f"contacts/{contact}/deletion")["message"]
    assert "The 1 activity logged on them goes too." in message and "Their 1 deal stays, without a main contact." in message
    api.delete(f"contacts/{contact}")
    assert api.leftovers() == []
    api.post(f"deals/{deal}/move", stage="New")  # Moving back still works.
    assert api.get(f"deals/{deal}")["contact"] is None


def test_a_deal(api):
    deal = api.deal(value=18000, stage="Won")
    api.step(deal_id=deal)
    message = api.get(f"deals/{deal}/deletion")["message"]
    assert "Its history and 1 activity go too." in message and "$18,000 of won revenue goes with it." in message
    api.delete(f"deals/{deal}")
    everything = api.everything()
    assert everything["deals"] == everything["activities"] == everything["stage_entries"] == []


def test_an_activity(api):
    deal = api.deal()
    plain = api.step("Call Dana", 1, deal_id=deal)
    assert "Call Dana" in api.get(f"activities/{plain}/deletion")["message"]
    both = api.post("activities", deal_id=deal, type="Call", description="Talked", happened_on=day(0), follow_up="Write", due_on=day(1))["id"]
    answer = api.get(f"activities/{both}/deletion")
    assert answer["title"] == "Delete this call?" and "“Write”, goes with it" in answer["message"]
    api.delete(f"activities/{both}")
    api.delete(f"activities/{plain}")
    assert api.get("dashboard")["first"]["reason"] == "No next step"


def test_no_leftovers_after_deleting_any_record_of_the_sample_data(sample):
    data = sample.everything()
    for activity in data["activities"][::7]:
        sample.delete(f"activities/{activity[0]}")
    for contact in data["contacts"][::3]:
        sample.delete(f"contacts/{contact[0]}")
        assert sample.leftovers() == []
    for deal in data["deals"]:
        sample.delete(f"deals/{deal[0]}")
        assert sample.leftovers() == []
    for organization in data["organizations"]:
        sample.delete(f"organizations/{organization[0]}")
    assert sample.leftovers() == []
    for column_ in sample.get("pipeline")["columns"]:
        assert column_["cards"] == []
