"""Small helpers the rest of the store shares."""

from sqlalchemy import Connection, Table, select

from app.refused import Refused, gone

SINGULAR = {"organizations": "organization", "contacts": "contact", "deals": "deal", "activities": "activity"}


def one(conn: Connection, table: Table, id: int):
    row = conn.execute(select(table).where(table.c.id == id)).one_or_none()
    if row is None:
        raise gone(SINGULAR[table.name])
    return row


def linked(conn: Connection, table: Table, id: int | None, field: str):
    """A record chosen in a form, which may have been deleted since the form was opened."""
    if id is None:
        return None
    row = conn.execute(select(table).where(table.c.id == id)).one_or_none()
    if row is None:
        raise Refused(f"That {SINGULAR[table.name]} isn't here any more. Choose another one.", field)
    return row


def ref(id: int | None, name: str | None) -> dict | None:
    return None if id is None else {"id": id, "name": name}
