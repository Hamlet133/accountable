"""W1 to W6, G1 to G5, G11 and G12: the riskiest rules, tried on a small world of records without a database.

`World` keeps deals and contacts and applies what the rules answer, the way the store does.
"""

from dataclasses import replace
from datetime import date, timedelta
from itertools import permutations

import pytest

from app.refused import Refused
from app.rules import moves, stages
from app.rules.moves import Contact, Deal, Entry

TODAY = date(2026, 12, 26)
LATER = TODAY + timedelta(days=21)
CLOSE = date(2027, 1, 15)
OPEN = stages.OPEN


class World:
    def __init__(self, status="Lead"):
        self.contacts = {1: Contact(1, "Dana Reyes", status), 2: Contact(2, "Nina Petrov", "Qualified")}
        self.deals, self.logs, self.outcome = {}, {}, None

    def deal(self, name, stage="Proposal", contact=1, close=CLOSE, probability=None):
        self.deals[name] = Deal(stage, probability if probability is not None else stages.USUAL_PROBABILITY[stage], close, contact, "Harbor Lane")
        self.logs[name] = [Entry(None, stage)]
        return self

    def _given(self, name, new_contact=None):
        involved = {self.deals[name].contact_id, new_contact}
        held = {deal.contact_id for other, deal in self.deals.items() if other != name and deal.stage == "Won"}
        return {id: replace(c, held_by_another_win=id in held) for id, c in self.contacts.items() if id in involved}

    def _apply(self, name, outcome, from_stage):
        self.deals[name] = replace(self.deals[name], stage=outcome.stage, probability=outcome.probability, close_date=outcome.close_date)
        for contact in outcome.contacts:
            self.contacts[contact.id] = replace(contact, held_by_another_win=False)
        self.logs[name].append(Entry(from_stage, outcome.stage, tuple(outcome.changes)))
        self.outcome = outcome
        return self

    def add(self, name, stage, contact=1, today=TODAY, **typed):
        self.deals[name], self.logs[name] = Deal(None, 0, None, contact, "Harbor Lane"), []
        return self._apply(name, moves.decide(self.deals[name], stage, today, [], self._given(name), **typed), None)

    def move(self, name, stage, today=TODAY, **typed):
        deal, contact = self.deals[name], typed.get("contact_id")
        self._apply(name, moves.decide(deal, stage, today, self.logs[name], self._given(name, contact), **typed), deal.stage)
        return self.change(name, contact_id=typed.get("contact_id", deal.contact_id))

    def undo(self, name, today=TODAY):
        deal = self.deals[name]
        return self._apply(name, moves.undo(deal, self.logs[name], self._given(name), today), deal.stage)

    def by_hand(self, contact, status):
        self.contacts[contact] = replace(self.contacts[contact], status=status, status_before_win=None)
        return self

    def correct(self, name, contact_id):
        """The main contact changed in the deal's form, with the stage as it was."""
        deal = self.deals[name]
        changed, self.said = moves.correct_contact(deal, contact_id, self._given(name, contact_id))
        for contact in changed:
            self.contacts[contact.id] = replace(contact, held_by_another_win=False)
        return self.change(name, contact_id=contact_id)

    def change(self, name, **fields):
        self.deals[name] = replace(self.deals[name], **fields)
        return self

    @property
    def dana(self):
        return self.contacts[1].status

    @property
    def nina(self):
        return self.contacts[2].status


# Every pair of stages


@pytest.mark.parametrize(("start", "end"), list(permutations(stages.STAGES, 2)))
def test_every_pair_of_stages(start, end):
    world = World().deal("A", "Proposal").move("A", start) if start != "Proposal" else World().deal("A", "Proposal")
    world.move("A", end)
    deal = world.deals["A"]
    assert deal.stage == end
    assert deal.probability == stages.USUAL_PROBABILITY[end]
    assert deal.close_date == (CLOSE if end in OPEN else TODAY)
    assert world.dana == ("Customer" if end == "Won" else "Lead")
    assert world.outcome.can_undo == (start not in OPEN or end not in OPEN)
    assert [offer.kind for offer in world.outcome.offers] == (["next_step"] if end == "Won" else [])


@pytest.mark.parametrize(("start", "end"), [pair for pair in permutations(stages.STAGES, 2) if set(pair) - set(OPEN)])
def test_undo_puts_everything_back_for_every_pair(start, end):
    world = World().deal("A", "Proposal")
    if start != "Proposal":
        world.move("A", start)
    before, status = world.deals["A"], world.dana
    world.move("A", end).undo("A")
    assert (world.deals["A"], world.dana) == (before, status)


# Winning and losing


def test_winning():
    world = World().deal("A").move("A", "Won")
    assert (world.deals["A"].close_date, world.deals["A"].probability, world.dana) == (TODAY, 100, "Customer")
    assert world.outcome.message == "Won. Close date set to today. Dana is now a customer."
    offer = world.outcome.offers[0]
    assert (offer.what, offer.due_on) == ("Agree the first step with Dana", date(2027, 1, 2))


def test_winning_without_a_contact():
    world = World().deal("A", contact=None).move("A", "Won")
    assert world.outcome.message == "Won. Close date set to today."
    assert world.outcome.offers[0].what == "Agree the first step with Harbor Lane"


def test_winning_with_someone_who_is_a_customer_already():
    world = World("Customer").deal("A").move("A", "Won")
    assert world.outcome.message == "Won. Close date set to today."
    assert world.move("A", "Proposal").dana == "Customer"


def test_losing():
    world = World().deal("A").move("A", "Lost")
    assert (world.deals["A"].close_date, world.deals["A"].probability, world.dana) == (TODAY, 0, "Lead")
    assert (world.outcome.message, world.outcome.offers) == ("Lost. Close date set to today.", [])


def test_losing_a_deal_with_follow_ups_offers_to_mark_them_done():
    world = World().deal("A").change("A", follow_ups_to_do=2).move("A", "Lost")
    assert [(offer.kind, offer.text) for offer in world.outcome.offers] == [("mark_done", "This deal still has 2 follow-ups to do. Mark them all done?")]


# Moving back


def test_moving_back_weeks_later_puts_back_the_close_date_and_the_status():
    world = World("Qualified").deal("A").move("A", "Won").move("A", "Negotiation", today=LATER)
    assert (world.deals["A"].close_date, world.deals["A"].probability, world.dana) == (CLOSE, 75, "Qualified")
    assert world.outcome.message == "Moved back to Negotiation. Close date set to Jan 15. Dana is qualified again."


def test_moving_back_after_the_close_date_was_corrected_by_hand():
    world = World().deal("A").move("A", "Won").change("A", close_date=date(2026, 12, 1)).move("A", "Proposal")
    assert world.deals["A"].close_date == CLOSE


def test_moving_back_restores_an_empty_close_date():
    world = World().deal("A", close=None).move("A", "Won").move("A", "Proposal")
    assert world.deals["A"].close_date is None


def test_a_status_changed_by_hand_stays():
    assert World().deal("A").move("A", "Won").by_hand(1, "Qualified").move("A", "Proposal").dana == "Qualified"
    assert World().deal("A").move("A", "Won").by_hand(1, "Customer").move("A", "Proposal").dana == "Customer"
    assert World().deal("A").move("A", "Won").by_hand(1, "Qualified").undo("A").dana == "Qualified"


def test_two_won_deals_with_one_contact():
    world = World().deal("A").deal("B").move("A", "Won").move("B", "Won")
    assert world.move("A", "Proposal").dana == "Customer"
    assert world.move("B", "Proposal").dana == "Lead"


def test_two_won_deals_with_one_contact_moved_back_the_other_way_round():
    world = World().deal("A").deal("B").move("A", "Won").move("B", "Won")
    assert world.move("B", "Proposal").dana == "Customer"
    assert world.move("A", "Proposal").dana == "Lead"


# The main contact corrected on a won deal (G12)


def test_correcting_the_contact_moves_the_customer_status():
    world = World().deal("A").move("A", "Won").correct("A", 2)
    assert (world.dana, world.nina) == ("Lead", "Customer")
    assert world.said == "Dana is a lead again. Nina is now a customer."
    assert world.move("A", "Proposal").nina == "Qualified" and world.dana == "Lead"


def test_correcting_it_there_and_back_leaves_everyone_as_after_the_win():
    world = World().deal("A").move("A", "Won").correct("A", 2).correct("A", 1)
    assert (world.dana, world.nina) == ("Customer", "Qualified")
    assert world.move("A", "Proposal").dana == "Lead"


def test_undo_of_the_win_after_a_correction():
    world = World().deal("A").move("A", "Won").correct("A", 2).undo("A")
    assert (world.dana, world.nina) == ("Lead", "Qualified")


def test_a_correction_leaves_a_status_changed_by_hand():
    assert World().deal("A").move("A", "Won").by_hand(1, "Qualified").correct("A", 2).dana == "Qualified"
    assert World("Qualified").deal("A").move("A", "Won").by_hand(1, "Lead").by_hand(1, "Customer").correct("A", 2).dana == "Customer"


def test_a_correction_keeps_a_customer_of_another_won_deal():
    world = World().deal("A").deal("B").move("A", "Won").move("B", "Won").correct("A", 2)
    assert (world.dana, world.nina, world.said) == ("Customer", "Customer", "Nina is now a customer.")
    assert world.move("B", "Proposal").dana == "Lead"


def test_a_correction_to_someone_who_is_a_customer_already():
    world = World().deal("A").by_hand(2, "Customer").move("A", "Won").correct("A", 2)
    assert (world.dana, world.nina, world.said) == ("Lead", "Customer", "Dana is a lead again.")
    assert world.move("A", "Proposal").nina == "Customer"


def test_the_contact_emptied_and_filled_in_later():
    world = World().deal("A").move("A", "Won").correct("A", None)
    assert (world.dana, world.said) == ("Lead", "Dana is a lead again.")
    assert world.correct("A", 2).nina == "Customer"


def test_a_contact_changed_on_a_deal_that_is_not_won_changes_no_status():
    for stage in (*OPEN, "Lost"):
        world = World().deal("A", stage).correct("A", 2)
        assert (world.dana, world.nina, world.said) == ("Lead", "Qualified", "")


def test_the_contact_changed_in_the_same_form_as_the_stage():
    world = World().deal("A").move("A", "Won", contact_id=2)
    assert (world.dana, world.nina) == ("Lead", "Customer")
    assert world.outcome.offers[0].what == "Agree the first step with Nina"
    world = World().deal("A").move("A", "Won").move("A", "Lost", contact_id=2)
    assert (world.dana, world.nina) == ("Lead", "Qualified")
    # The win stands again, and its contact is Nina by now.
    assert world.undo("A").nina == "Customer" and world.dana == "Lead"


@pytest.mark.parametrize("already", ["by hand", "another win"])
def test_undo_gives_the_win_to_a_new_contact_whoever_had_it_before(already):
    """G12, when leaving Won didn't change the first contact's status."""
    world = World("Customer" if already == "by hand" else "Lead").deal("A")
    if already == "another win":
        world.deal("B").move("B", "Won")
    world.move("A", "Won").move("A", "Lost", contact_id=2)
    assert (world.dana, world.nina) == ("Customer", "Qualified")
    assert world.undo("A").nina == "Customer" and world.dana == "Customer"
    assert world.move("A", "Proposal").nina == "Qualified"


def test_undo_of_lost_after_won_leaves_a_status_changed_by_hand():
    """W4, G2, whether it was changed before the move or after it."""
    assert World().deal("A").move("A", "Won").move("A", "Lost").by_hand(1, "Qualified").undo("A").dana == "Qualified"
    assert World().deal("A").move("A", "Won").by_hand(1, "Qualified").move("A", "Lost").undo("A").dana == "Qualified"


def test_another_deal_does_not_take_away_what_a_standing_win_gave():
    world = World().deal("A").deal("B").move("A", "Won")
    assert world.move("B", "Won").move("B", "Proposal").dana == "Customer"


def test_the_main_contact_deleted_after_the_win():
    world = World().deal("A").move("A", "Won").change("A", contact_id=None)
    del world.contacts[1]
    world.move("A", "Proposal")
    assert (world.deals["A"].close_date, world.outcome.contacts) == (CLOSE, [])


# Straight from won to lost, and back (G1)


def test_won_then_lost():
    world = World().deal("A").move("A", "Won").move("A", "Lost", today=LATER)
    assert (world.deals["A"].close_date, world.deals["A"].probability, world.dana) == (LATER, 0, "Lead")
    assert world.outcome.message == "Lost. Close date set to today. Dana is a lead again."


def test_won_then_lost_then_open():
    world = World().deal("A").move("A", "Won").move("A", "Lost").move("A", "Proposal", today=LATER)
    assert (world.deals["A"].close_date, world.dana) == (CLOSE, "Lead")


def test_lost_then_won_then_open():
    world = World().deal("A").move("A", "Lost").move("A", "Won").move("A", "Proposal", today=LATER)
    assert (world.deals["A"].close_date, world.dana) == (CLOSE, "Lead")


# Undo (G2)


def test_undo_puts_back_a_probability_set_by_hand_and_moving_back_does_not():
    assert World().deal("A", probability=65).move("A", "Won").undo("A").deals["A"].probability == 65
    assert World().deal("A", probability=65).move("A", "Won").move("A", "Proposal").deals["A"].probability == 50


def test_undo_puts_back_the_place():
    assert World().deal("A").change("A", place=3).move("A", "Won").undo("A").outcome.place == 3


def test_undo_then_win_again_then_move_back():
    world = World().deal("A").move("A", "Won").undo("A").change("A", close_date=LATER).move("A", "Won").move("A", "Proposal", today=LATER)
    assert (world.deals["A"].close_date, world.dana) == (LATER, "Lead")


def test_undo_of_lost_after_won_makes_them_a_customer_and_a_later_move_back_still_works():
    world = World().deal("A").move("A", "Won").move("A", "Lost").undo("A")
    assert (world.deals["A"].stage, world.dana) == ("Won", "Customer")
    assert world.move("A", "Proposal").dana == "Lead"
    assert world.deals["A"].close_date == CLOSE


def test_undoing_a_move_back_keeps_the_contact_in_the_log():
    world = World().deal("A").deal("B").move("A", "Won").move("B", "Won").move("B", "Proposal").undo("B")
    assert (world.deals["B"].stage, world.dana) == ("Won", "Customer")
    assert world.move("A", "Proposal").dana == "Customer"
    assert world.move("B", "Proposal").dana == "Lead"


def test_nothing_to_undo():
    for world in (World().deal("A"), World().deal("A").move("A", "New"), World().add("A", "Won")):
        with pytest.raises(Refused):
            world.undo("A")


# Straight into Won or Lost (W6, G3, G11)


def test_added_straight_into_won():
    world = World().add("A", "Won")
    assert (world.deals["A"].close_date, world.deals["A"].probability, world.dana) == (TODAY, 100, "Customer")
    assert not world.outcome.can_undo
    assert [offer.kind for offer in world.outcome.offers] == ["next_step"]


def test_added_straight_into_won_in_the_past():
    world = World().add("A", "Won", typed_close_date=date(2026, 3, 1))
    assert (world.deals["A"].close_date, world.outcome.offers, world.dana) == (date(2026, 3, 1), [], "Customer")


def test_added_straight_into_a_closed_stage_then_opened_has_no_close_date():
    for stage in stages.CLOSED:
        world = World().add("A", stage).move("A", "Proposal")
        assert (world.deals["A"].close_date, world.dana) == (None, "Lead")
        assert "Close date is now empty." in world.outcome.message


def test_added_to_an_open_stage():
    world = World().add("A", "Proposal", typed_close_date=CLOSE, typed_probability=60)
    assert (world.deals["A"].close_date, world.deals["A"].probability, world.outcome.message) == (CLOSE, 60, "")


# The stage changed in the form (G5), and close dates (W1, G11)


def test_a_close_date_typed_in_the_form_is_kept():
    world = World().deal("A").move("A", "Won", typed_close_date=date(2026, 12, 20))
    assert (world.deals["A"].close_date, world.outcome.message) == (date(2026, 12, 20), "Won. Close date set to Dec 20. Dana is now a customer.")
    # W2, G5: only a deal added as won, some time ago, gets no offer (W6).
    assert [(offer.kind, offer.due_on) for offer in world.outcome.offers] == [("next_step", date(2027, 1, 2))]
    assert world.move("A", "Proposal").deals["A"].close_date == CLOSE
    assert World().deal("A").move("A", "Won").move("A", "Proposal", typed_close_date=LATER).deals["A"].close_date == LATER


def test_a_close_date_emptied_in_the_form_stays_empty():
    """D3, G5. A closed deal needs one, so there it becomes today (W1)."""
    assert World().deal("A").move("A", "Negotiation", typed_close_date=None).deals["A"].close_date is None
    world = World().deal("A").move("A", "Won").move("A", "Proposal", typed_close_date=None)
    assert (world.deals["A"].close_date, world.outcome.message) == (None, "Moved back to Proposal. Close date is now empty. Dana is a lead again.")
    assert World().deal("A").move("A", "Won", typed_close_date=None).deals["A"].close_date == TODAY


def test_a_closed_deal_needs_a_close_date_up_to_today():
    with pytest.raises(Refused, match="needs its close date"):
        moves.check_close_date("Won", None, TODAY)
    with pytest.raises(Refused, match="can't close in the future"):
        moves.check_close_date("Lost", TODAY + timedelta(days=1), TODAY)
    moves.check_close_date("Won", TODAY, TODAY)
    moves.check_close_date("Proposal", None, TODAY)
    with pytest.raises(Refused):
        World().deal("A").move("A", "Won", typed_close_date=LATER)


# What the log says (H3)


def test_the_log_says_who_changed_what():
    world = World().deal("A").move("A", "Won")
    changes = {(c.record, c.field): (c.before, c.after, c.by) for c in world.outcome.changes}
    assert changes[("deal", "close_date")] == (CLOSE, TODAY, "Accountable")
    assert changes[("deal", "probability")] == (50, 100, "Accountable")
    assert changes[("contact", "status")] == ("Lead", "Customer", "Accountable")
    world = World().deal("A").move("A", "Won", typed_close_date=date(2026, 12, 20))
    assert world.outcome.changes[0].by == "You"


def test_moves_between_open_stages_keep_the_close_date_and_say_little():
    world = World().deal("A").move("A", "Negotiation")
    assert (world.deals["A"].close_date, world.outcome.message, world.outcome.can_undo) == (CLOSE, "Moved to Negotiation.", False)
