"""What a move changes, and what moving back restores (W1 to W6, G1 to G5, G11, G12).

Every move goes through `decide`, and every Undo through `undo`. Both are given the records as they are now and
answer with the records as they should become, plus what changed, which the store writes into the deal's log.
"""

from dataclasses import dataclass, field, replace
from datetime import date, timedelta

from app.refused import Refused
from app.rules import stages
from app.rules.words import count, first_name, short_date

CUSTOMER = "Customer"
YOU, ACCOUNTABLE = "You", "Accountable"
DAYS_TO_FIRST_STEP = 7
SAME = object()
"""The main contact or the close date when the form didn't change it."""


@dataclass(frozen=True)
class Deal:
    stage: str | None
    """None for a deal that's being added."""
    probability: int
    close_date: date | None
    contact_id: int | None
    organization: str
    place: int = 0
    follow_ups_to_do: int = 0


@dataclass(frozen=True)
class Contact:
    id: int
    name: str
    status: str
    status_before_win: str | None = None
    held_by_another_win: bool = False
    """They're the main contact of another deal that is won now."""


@dataclass(frozen=True)
class Change:
    """One thing a move changed."""

    record: str
    field: str
    before: object
    after: object
    by: str = ACCOUNTABLE
    id: int | None = None
    name: str | None = None


@dataclass(frozen=True)
class Entry:
    """A stage entry already in the deal's log, newest last."""

    from_stage: str | None
    to_stage: str
    changes: tuple[Change, ...] = ()

    def change(self, record: str, field: str) -> Change | None:
        return next((c for c in self.changes if (c.record, c.field) == (record, field)), None)


@dataclass(frozen=True)
class Offer:
    """What to suggest next: a follow-up after a win (W2), or marking a lost deal's follow-ups done (W5)."""

    kind: str
    text: str
    what: str | None = None
    due_on: date | None = None


@dataclass(frozen=True)
class Outcome:
    stage: str
    probability: int
    close_date: date | None
    contacts: list[Contact]
    """Only those whose status changes."""
    changes: list[Change]
    message: str
    place: int | None = None
    """Only Undo decides the place. A move is told where the card was dropped."""
    can_undo: bool = False
    offers: list[Offer] = field(default_factory=list)


def check_close_date(stage: str, close_date: date | None, today: date) -> None:
    """W1 and G11: a won or lost deal closed on some day up to today."""
    if stages.is_open(stage):
        return
    if close_date is None:
        raise Refused("A won or lost deal needs its close date, because the monthly charts count by it.", "close_date")
    if close_date > today:
        raise Refused("A won or lost deal can't close in the future. Use today or an earlier day.", "close_date")


def _last(entries: list[Entry], wanted) -> Entry | None:
    return next((entry for entry in reversed(entries) if wanted(entry)), None)


def _take_back_win(contact_id: int | None, contacts: dict[int, Contact]) -> Contact | None:
    """W4, G4, G12: while a deal is won, the customer it made is its main contact. They go back to the status they
    had, unless it was changed by hand since (then nothing is remembered) or another won deal makes them a customer."""
    contact = contacts.get(contact_id)
    if not contact or contact.held_by_another_win or not contact.status_before_win or contact.status != CUSTOMER:
        return None
    return replace(contact, status=contact.status_before_win, status_before_win=None)


def _win(contact: Contact) -> Contact:
    if contact.status == CUSTOMER:
        return contact
    return replace(contact, status=CUSTOMER, status_before_win=contact.status)


def _status_change(before: Contact, after: Contact) -> Change:
    return Change("contact", "status", before.status, after.status, id=before.id, name=before.name)


def _status_words(before: Contact, after: Contact) -> str | None:
    if before.status == after.status:
        return None
    name = first_name(after.name)
    if after.status == CUSTOMER:
        return f"{name} is now a customer."
    return f"{name} is {'a lead' if after.status == 'Lead' else after.status.lower()} again."


def _date_words(before: date | None, after: date | None, today: date) -> str | None:
    if before == after:
        return None
    if after is None:
        return "Close date is now empty."
    return f"Close date set to {'today' if after == today else short_date(after, today)}."


def _open_close_date(entries: list[Entry]) -> date | None:
    """W4, G3: the close date it had while it was last open. Empty if it never was."""
    closed = _last(entries, lambda e: e.from_stage in stages.OPEN and e.to_stage in stages.CLOSED)
    if closed is None:
        return None
    change = closed.change("deal", "close_date")
    return change.before if change else None


def decide(
    deal: Deal,
    to_stage: str,
    today: date,
    entries: list[Entry],
    contacts: dict[int, Contact],
    typed_close_date: date | None | object = SAME,
    typed_probability: int | None = None,
    contact_id: int | None | object = SAME,
) -> Outcome:
    """Move a deal to another stage, or add one there (`deal.stage` is None). A close date or probability typed in
    the same form is kept, also when the date was emptied (G5, D3). With another main contact in that form, a win is taken back from the one before and
    given to the new one (G12)."""
    before, deal = deal, deal if contact_id is SAME else replace(deal, contact_id=contact_id)
    adding = deal.stage is None
    closing = not stages.is_open(to_stage)
    leaving_closed = not adding and not stages.is_open(deal.stage)

    # A closed deal needs a date, so there an emptied one becomes today (W1, G11).
    typed = typed_close_date is not SAME and not (closing and typed_close_date is None)
    if typed:
        close_date = typed_close_date
    elif closing:
        close_date = today
    elif leaving_closed:
        close_date = _open_close_date(entries)
    else:
        close_date = deal.close_date
    check_close_date(to_stage, close_date, today)

    probability = stages.probability(to_stage, typed_probability)
    touched: dict[int, Contact] = {}

    # G1: what a win changed is put back first, then the new move applies.
    if deal.stage == stages.WON and (restored := _take_back_win(before.contact_id, contacts)):
        touched[restored.id] = restored
    if to_stage == stages.WON and deal.contact_id in contacts:
        touched[deal.contact_id] = _win(touched.get(deal.contact_id, contacts[deal.contact_id]))

    changes = []
    # Kept even when the date stays the same: it's what moving back puts back.
    if deal.close_date != close_date or (closing and not adding):
        changes.append(Change("deal", "close_date", deal.close_date, close_date, YOU if typed else ACCOUNTABLE))
    if not adding and deal.probability != probability:
        changes.append(Change("deal", "probability", deal.probability, probability, YOU if typed_probability is not None and stages.is_open(to_stage) else ACCOUNTABLE))
    if not adding:
        changes.append(Change("deal", "place", deal.place, None))
    if deal.stage == stages.WON:
        # Undo needs to know whose win it was, also when their status didn't change (G12).
        changes.append(Change("deal", "main_contact_id", before.contact_id, deal.contact_id))
    moved = [contact for id, contact in touched.items() if contact != contacts[id]]
    changes += [_status_change(contacts[contact.id], contact) for contact in moved]
    words = [f"{to_stage}." if closing else "" if adding else f"Moved {'back ' if leaving_closed else ''}to {to_stage}."]
    if closing or leaving_closed:
        words.append(_date_words(None if closing else deal.close_date, close_date, today))
    words += [_status_words(contacts[contact.id], contact) for contact in moved]

    return Outcome(
        stage=to_stage,
        probability=probability,
        close_date=close_date,
        contacts=moved,
        changes=changes,
        message=" ".join(word for word in words if word),
        can_undo=not adding and (closing or leaving_closed),
        offers=_offers(deal, to_stage, close_date, today, contacts),
    )


def correct_contact(deal: Deal, contact_id: int | None, contacts: dict[int, Contact]) -> tuple[list[Contact], str]:
    """G12: another main contact on a deal that stays won. Answers with those whose status changes, and the words."""
    if deal.stage != stages.WON or contact_id == deal.contact_id:
        return [], ""
    after = [_take_back_win(deal.contact_id, contacts), _win(contacts[contact_id]) if contact_id in contacts else None]
    moved = [contact for contact in after if contact and contact != contacts[contact.id]]
    return moved, " ".join(filter(None, (_status_words(contacts[contact.id], contact) for contact in moved)))


def _offers(deal: Deal, to_stage: str, close_date: date | None, today: date, contacts: dict[int, Contact]) -> list[Offer]:
    # An earlier sale that's only being entered now needs no first step (W6). A deal that's won now does (W2, G5).
    entered_late = deal.stage is None and close_date != today
    if to_stage == stages.WON and not entered_late:
        contact = contacts.get(deal.contact_id)
        who = first_name(contact.name) if contact else deal.organization
        return [Offer("next_step", "Agree the next step while it's fresh.", f"Agree the first step with {who}", today + timedelta(days=DAYS_TO_FIRST_STEP))]
    if to_stage == stages.LOST and deal.follow_ups_to_do:
        number = deal.follow_ups_to_do
        return [Offer("mark_done", f"This deal still has {count(number, 'follow-up')} to do. Mark {'it' if number == 1 else 'them all'} done?")]
    return []


def undo(deal: Deal, entries: list[Entry], contacts: dict[int, Contact], today: date) -> Outcome:
    """G2: put back everything the deal's latest move changed. A status changed by hand since then stays (W4)."""
    last = entries[-1] if entries else None
    if not last or last.from_stage is None or (stages.is_open(last.from_stage) and stages.is_open(last.to_stage)):
        raise Refused("There's nothing to undo here. Move the deal instead.", status=409)

    def before(name: str, now):
        change = last.change("deal", name)
        return change.before if change else now

    close_date, probability = before("close_date", deal.close_date), before("probability", deal.probability)

    touched: dict[int, Contact] = {}
    if last.to_stage == stages.WON and (restored := _take_back_win(deal.contact_id, contacts)):
        touched[restored.id] = restored
    if last.from_stage == stages.WON and deal.contact_id in contacts:
        contact, change, whose = contacts[deal.contact_id], last.change("contact", "status"), last.change("deal", "main_contact_id")
        # The win stands again, so a new contact gets it (G12). The same one gets it back, unless their status was changed by hand (W4).
        is_new = whose is not None and whose.before != contact.id
        if is_new or (change and change.before == CUSTOMER and (change.id != contact.id or contact.status == change.after)):
            touched[contact.id] = _win(contact)

    changes = [Change("deal", "close_date", deal.close_date, close_date)]
    if deal.probability != probability:
        changes.append(Change("deal", "probability", deal.probability, probability))
    changes.append(Change("deal", "place", deal.place, None))
    moved = [contact for id, contact in touched.items() if contact != contacts[id]]
    changes += [_status_change(contacts[contact.id], contact) for contact in moved]
    words = [f"Undone. Back in {last.from_stage}.", _date_words(deal.close_date, close_date, today)]
    words += [_status_words(contacts[contact.id], contact) for contact in moved]
    return Outcome(
        stage=last.from_stage,
        probability=probability,
        close_date=close_date,
        contacts=moved,
        changes=changes,
        message=" ".join(word for word in words if word),
        place=before("place", None),
    )
