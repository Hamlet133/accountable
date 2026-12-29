from datetime import date

from sqlalchemy import Connection, delete, insert, update

from app.db import now
from app.refused import Refused
from app.rules import checks
from app.rules.words import count, short_date
from app.store import find
from app.tables import activities, contacts, deals


def _check(fields: dict, today: date) -> dict:
    checks.activity(fields["description"], fields["happened_on"], fields["follow_up"], fields["due_on"], today)
    # A plain next step hasn't happened yet, so it has no day (A3).
    return fields if fields["description"] else {**fields, "happened_on": None}


def add(conn: Connection, fields: dict, today: date) -> int:
    if (fields["contact_id"] is None) == (fields["deal_id"] is None):
        raise Refused("Choose the contact or the deal this belongs to.")
    find.one(conn, *((deals, fields["deal_id"]) if fields["deal_id"] is not None else (contacts, fields["contact_id"])))
    values = {**_check(fields, today), "created_at": now(), "created_on": today, "is_sample": False}
    return conn.execute(insert(activities).values(**values)).inserted_primary_key[0]


def edit(conn: Connection, id: int, fields: dict, today: date) -> None:
    row = find.one(conn, activities, id)
    fields = _check(fields, today)
    if not fields["follow_up"]:
        fields = {**fields, "done_on": None}
    conn.execute(update(activities).where(activities.c.id == row.id).values(**fields))


def _follow_up(conn: Connection, id: int):
    row = find.one(conn, activities, id)
    if not row.follow_up:
        raise Refused("That activity has no next step any more.", status=409)
    return row


def mark_done(conn: Connection, id: int, today: date) -> dict:
    row = _follow_up(conn, id)
    if row.done_on is None:
        conn.execute(update(activities).where(activities.c.id == id).values(done_on=today))
    return {"message": "Marked done.", "deal_id": row.deal_id, "contact_id": row.contact_id}


def mark_not_done(conn: Connection, id: int) -> dict:
    _follow_up(conn, id)
    conn.execute(update(activities).where(activities.c.id == id).values(done_on=None))
    return {"message": "Marked not done."}


def change_date(conn: Connection, id: int, due_on: date, today: date) -> dict:
    _follow_up(conn, id)
    conn.execute(update(activities).where(activities.c.id == id).values(due_on=due_on))
    return {"message": f"Date changed to {short_date(due_on, today)}."}


def mark_all_done(conn: Connection, deal_id: int, today: date) -> dict:
    """W5: what's left to do on a lost deal."""
    find.one(conn, deals, deal_id)
    where = (activities.c.deal_id == deal_id, activities.c.follow_up.is_not(None), activities.c.done_on.is_(None))
    number = conn.execute(update(activities).where(*where).values(done_on=today)).rowcount
    return {"message": f"Marked {count(number, 'follow-up')} done."}


def deletion(conn: Connection, id: int) -> dict:
    row = find.one(conn, activities, id)
    if not row.description:
        return {"title": "Delete this next step?", "message": f"“{row.follow_up}” goes from the list. This can't be undone.", "allowed": True, "deals": []}
    step = f" Its next step, “{row.follow_up}”, goes with it." if row.follow_up else ""
    return {"title": f"Delete this {row.type.lower()}?", "message": f"This can't be undone.{step}", "allowed": True, "deals": []}


def remove(conn: Connection, id: int) -> None:
    find.one(conn, activities, id)
    conn.execute(delete(activities).where(activities.c.id == id))
