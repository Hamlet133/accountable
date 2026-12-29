"""Deals, their place on the board, and moving them. What a move changes is decided in `rules/moves.py`."""

from datetime import date

from sqlalchemy import Connection, delete, func, insert, select, update

from app.refused import Refused
from app.rules import figures, moves, stages
from app.rules.next_steps import due_words
from app.rules.words import count, money
from app.store import activities as activity_store
from app.store import find, log, timeline
from app.tables import activities, contacts, deals, organizations, stage_entries

TOP = object()
"""The place when nothing says where a card was dropped (P5, P6)."""


# Reading


def _next_steps(conn: Connection, *where) -> dict[int, object]:
    """Each deal's soonest follow-up still to do (N1)."""
    to_do = (activities.c.deal_id.is_not(None), activities.c.follow_up.is_not(None), activities.c.done_on.is_(None))
    query = select(activities).where(*to_do, *where).order_by(activities.c.due_on.desc(), activities.c.id.desc())
    return {row.deal_id: row for row in conn.execute(query)}


def _select():
    return (
        select(deals, organizations.c.name.label("organization"), contacts.c.name.label("contact"))
        .select_from(deals.join(organizations, organizations.c.id == deals.c.organization_id).outerjoin(contacts, contacts.c.id == deals.c.main_contact_id))
    )


def _shape(row, step, today: date) -> dict:
    late = stages.days_late(row.stage, row.close_date, today)
    return {
        "id": row.id,
        "name": row.name,
        "organization": find.ref(row.organization_id, row.organization),
        "contact": find.ref(row.main_contact_id, row.contact),
        "stage": row.stage,
        "stage_order": stages.STAGES.index(row.stage),
        "value": row.value,
        "probability": row.probability,
        "close_date": row.close_date,
        "late": f"{count(late, 'day')} late" if late else None,
        "next_step": {"what": step.follow_up, "due_on": step.due_on, "reason": due_words(step.due_on, today)} if step else None,
        "no_next_step": stages.is_open(row.stage) and step is None,
    }


def rows(conn: Connection, today: date, *where) -> list[dict]:
    steps = _next_steps(conn)
    query = _select().where(*where).order_by(func.lower(deals.c.name), deals.c.id)
    return [_shape(row, steps.get(row.id), today) for row in conn.execute(query)]


def for_figures(conn: Connection) -> list[figures.Deal]:
    been: dict[int, list[str]] = {}
    for row in conn.execute(select(stage_entries.c.deal_id, stage_entries.c.to_stage, stage_entries.c.from_stage)):
        been.setdefault(row.deal_id, []).extend(stage for stage in (row.from_stage, row.to_stage) if stage)
    query = select(deals.c.id, deals.c.stage, deals.c.value, deals.c.probability, deals.c.close_date)
    return [figures.Deal(row.stage, row.value, row.probability, row.close_date, tuple(been.get(row.id, ()))) for row in conn.execute(query)]


def open_figures(conn: Connection) -> list[dict]:
    """F3: the same two figures on the dashboard, the board and the Deals page."""
    query = select(deals.c.stage, deals.c.value, deals.c.probability).where(deals.c.stage.in_(stages.OPEN))
    total = figures.open_totals([figures.Deal(row.stage, row.value, row.probability) for row in conn.execute(query)])
    return [
        {"label": "Open pipeline", "value": total.value, "kind": "money"},
        {"label": "Expected revenue", "value": total.expected, "kind": "money"},
    ]


def table(conn: Connection, today: date) -> dict:
    return {"rows": rows(conn, today), "figures": open_figures(conn)}


def won_by_month(conn: Connection, today: date) -> list[figures.Month]:
    query = select(deals.c.stage, deals.c.value, deals.c.probability, deals.c.close_date).where(deals.c.stage == stages.WON)
    return figures.won_by_month([figures.Deal(row.stage, row.value, row.probability, row.close_date) for row in conn.execute(query)], today)


def page(conn: Connection, id: int, today: date) -> dict:
    find.one(conn, deals, id)
    return {
        **rows(conn, today, deals.c.id == id)[0],
        "next_steps": timeline.to_do(conn, today, activities.c.deal_id == id),
        "timeline": timeline.of(conn, today, [], [id]),
        "history": log.history(conn, id, today),
    }


def board(conn: Connection, today: date) -> dict:
    steps = _next_steps(conn)
    cards: dict[str, list[dict]] = {stage: [] for stage in stages.STAGES}
    money_in: dict[str, list[figures.Deal]] = {stage: [] for stage in stages.STAGES}
    for row in conn.execute(_select().order_by(deals.c.position, deals.c.id)):
        cards[row.stage].append(_shape(row, steps.get(row.id), today))
        money_in[row.stage].append(figures.Deal(row.stage, row.value, row.probability))
    columns = []
    for stage in stages.STAGES:
        total = figures.totals(money_in[stage])
        columns.append(
            {
                "stage": stage,
                "count": total.count,
                "value": total.value,
                "expected": total.expected if stages.is_open(stage) else None,
                "cards": cards[stage],
            }
        )
    return {"figures": open_figures(conn), "columns": columns}


# Places in a column


def column(conn: Connection, stage: str) -> list[int]:
    return list(conn.execute(select(deals.c.id).where(deals.c.stage == stage).order_by(deals.c.position, deals.c.id)).scalars())


def number_again(conn: Connection, ids: list[int]) -> None:
    """Number a column again from 0, touching only the cards whose place changed."""
    if not ids:
        return
    now = {row.id: row.position for row in conn.execute(select(deals.c.id, deals.c.position).where(deals.c.id.in_(ids)))}
    for position, id in enumerate(ids):
        if now[id] != position:
            conn.execute(update(deals).where(deals.c.id == id).values(position=position))


def _put(conn: Connection, id: int, stage: str, place) -> None:
    """Put a deal that's already at this stage in its place: TOP, a number, or above another deal (None is the bottom)."""
    others = [other for other in column(conn, stage) if other != id]
    if place is TOP:
        index = 0
    elif isinstance(place, Above):
        index = others.index(place.deal_id) if place.deal_id in others else len(others)
    else:
        index = min(place, len(others))
    number_again(conn, [*others[:index], id, *others[index:]])


class Above:
    """The deal a card was dropped above, which stays right even if the board on screen is out of date."""

    def __init__(self, deal_id: int | None):
        self.deal_id = deal_id


# Moving


def _given(conn: Connection, row, contact_id: int | None, organization: str):
    """What the rules need to know to decide a move. The contact is the one typed, and the deal still has its own."""
    entries = [log.entry(entry) for entry in log.rows(conn, row.id)] if row else []
    own = row.main_contact_id if row else contact_id
    involved = {id for id in (own, contact_id) if id is not None}
    held = log.held_by_wins(conn, row.id if row else None)
    people = {
        person.id: moves.Contact(person.id, person.name, person.status, person.status_before_win, person.id in held)
        for person in conn.execute(select(contacts).where(contacts.c.id.in_(involved)))
    }
    to_do = 0
    if row:
        where = (activities.c.deal_id == row.id, activities.c.follow_up.is_not(None), activities.c.done_on.is_(None))
        to_do = conn.execute(select(func.count()).select_from(activities).where(*where)).scalar_one()
    deal = moves.Deal(
        stage=row.stage if row else None,
        probability=row.probability if row else 0,
        close_date=row.close_date if row else None,
        contact_id=own,
        organization=organization,
        place=column(conn, row.stage).index(row.id) if row else 0,
        follow_ups_to_do=to_do,
    )
    return deal, entries, people


def _organization_name(conn: Connection, id: int) -> str:
    return conn.execute(select(organizations.c.name).where(organizations.c.id == id)).scalar_one()


def _save_statuses(conn: Connection, people: list[moves.Contact]) -> None:
    for person in people:
        conn.execute(update(contacts).where(contacts.c.id == person.id).values(status=person.status, status_before_win=person.status_before_win))


def _save(conn: Connection, id: int, from_stage: str | None, outcome: moves.Outcome, place, today: date) -> dict:
    """Write everything a move decided, in the transaction of the whole change (K4)."""
    conn.execute(update(deals).where(deals.c.id == id).values(stage=outcome.stage, probability=outcome.probability, close_date=outcome.close_date))
    _save_statuses(conn, outcome.contacts)
    if from_stage:
        number_again(conn, column(conn, from_stage))
    _put(conn, id, outcome.stage, place)
    entry_id = log.write(conn, id, from_stage, outcome.stage, outcome.changes, today)
    return {
        "id": id,
        "message": outcome.message,
        "undo": entry_id if outcome.can_undo else None,
        "offers": [{"kind": o.kind, "text": o.text, "what": o.what, "due_on": o.due_on} for o in outcome.offers],
    }


def _still(id: int, message: str | None = None) -> dict:
    return {"id": id, "message": message, "undo": None, "offers": []}


def move(conn: Connection, id: int, stage: str, place, today: date) -> dict:
    row = find.one(conn, deals, id)
    if row.stage == stage:
        _put(conn, id, stage, place)
        return _still(id)
    deal, entries, people = _given(conn, row, row.main_contact_id, _organization_name(conn, row.organization_id))
    return _save(conn, id, row.stage, moves.decide(deal, stage, today, entries, people), place, today)


def undo(conn: Connection, id: int, entry_id: int, today: date) -> dict:
    row = find.one(conn, deals, id)
    if log.rows(conn, id)[-1].id != entry_id:
        raise Refused("This deal has moved again since then, so that move can't be undone. Move the deal instead.", status=409)
    deal, entries, people = _given(conn, row, row.main_contact_id, _organization_name(conn, row.organization_id))
    outcome = moves.undo(deal, entries, people, today)
    return _save(conn, id, row.stage, outcome, TOP if outcome.place is None else outcome.place, today)


# Adding, editing and deleting


def _with_new(conn: Connection, fields: dict, new_organization: dict | None, new_contact: dict | None, today: date) -> dict:
    """T4: a deal's form can add its organization and its contact."""
    kept = dict(created_on=today, is_sample=False)
    if new_organization:
        fields = {**fields, "organization_id": conn.execute(insert(organizations).values(**new_organization, **kept)).inserted_primary_key[0]}
    if new_contact:
        values = {**new_contact, "organization_id": fields["organization_id"], "status": "Lead"}
        fields = {**fields, "main_contact_id": conn.execute(insert(contacts).values(**values, **kept)).inserted_primary_key[0]}
    return fields


def add(conn: Connection, fields: dict, stage: str, probability: int | None, close_date: date | None, today: date, *, new_organization=None, new_contact=None, next_step=None) -> dict:
    fields = _with_new(conn, fields, new_organization, new_contact, today)
    if fields.get("organization_id") is None:
        raise Refused("Choose the organization this deal is with, or add a new one.", "organization_id")
    organization = find.linked(conn, organizations, fields["organization_id"], "organization_id")
    find.linked(conn, contacts, fields.get("main_contact_id"), "main_contact_id")
    deal, entries, people = _given(conn, None, fields.get("main_contact_id"), organization.name)
    outcome = moves.decide(deal, stage, today, entries, people, typed_close_date=close_date, typed_probability=probability)
    values = {**fields, "stage": stage, "probability": outcome.probability, "close_date": outcome.close_date, "position": len(column(conn, stage))}
    id = conn.execute(insert(deals).values(**values, created_on=today, is_sample=False)).inserted_primary_key[0]
    if next_step:
        activity_store.add(conn, {"type": "Note", "deal_id": id, "contact_id": None, "description": None, "happened_on": None, **next_step}, today)
    saved = _save(conn, id, None, outcome, TOP, today)
    return {**saved, "message": f"Added {fields['name']}. {saved['message']}".strip()}


def edit(conn: Connection, id: int, fields: dict, stage: str, probability: int | None, close_date: date | None, today: date, *, new_organization=None, new_contact=None) -> dict:
    row = find.one(conn, deals, id)
    fields = _with_new(conn, fields, new_organization, new_contact, today)
    if fields.get("organization_id") is None:
        raise Refused("Choose the organization this deal is with, or add a new one.", "organization_id")
    organization = find.linked(conn, organizations, fields["organization_id"], "organization_id")
    if fields.get("main_contact_id") != row.main_contact_id:
        find.linked(conn, contacts, fields.get("main_contact_id"), "main_contact_id")
    contact_id = fields.get("main_contact_id")
    deal, entries, people = _given(conn, row, contact_id, organization.name)
    conn.execute(update(deals).where(deals.c.id == id).values(**fields))
    if stage != row.stage:
        # G5: the same move as on the board. A close date or a probability typed in the same form is kept.
        typed = close_date if close_date != row.close_date else moves.SAME
        outcome = moves.decide(deal, stage, today, entries, people, typed_close_date=typed, typed_probability=probability, contact_id=contact_id)
        return _save(conn, id, row.stage, outcome, TOP, today)
    moves.check_close_date(stage, close_date, today)
    values = {"probability": stages.probability(stage, probability), "close_date": close_date}
    conn.execute(update(deals).where(deals.c.id == id).values(**values))
    changed, words = moves.correct_contact(deal, contact_id, people)
    _save_statuses(conn, changed)
    return _still(id, f"Saved. {words}".strip())


def deletion(conn: Connection, id: int) -> dict:
    row = find.one(conn, deals, id)
    logged = conn.execute(select(func.count()).select_from(activities).where(activities.c.deal_id == id)).scalar_one()
    parts = ["This can't be undone."]
    parts.append(f"Its history and {count(logged, 'activity', 'activities')} go too." if logged else "Its history goes too.")
    if row.stage == stages.WON and row.value:
        parts.append(f"{money(row.value)} of won revenue goes with it.")
    return {"title": f"Delete {row.name}?", "message": " ".join(parts), "allowed": True, "deals": []}


def remove(conn: Connection, id: int) -> None:
    row = find.one(conn, deals, id)
    conn.execute(delete(activities).where(activities.c.deal_id == id))
    conn.execute(delete(stage_entries).where(stage_entries.c.deal_id == id))
    conn.execute(delete(deals).where(deals.c.id == id))
    number_again(conn, column(conn, row.stage))
    if row.stage == stages.WON:
        # The sale did happen, so they stay a customer whatever becomes of their other deals (G12).
        log.forget_wins(conn, [row.main_contact_id])
