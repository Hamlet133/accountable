"""A deal's log: writing stage entries, and reading them back for the rules and for the screen. Nothing edits one."""

from collections.abc import Iterable
from dataclasses import asdict
from datetime import date, datetime

from sqlalchemy import Connection, insert, select

from app.db import now
from app.rules import stages
from app.rules.moves import YOU, Change, Entry, contacts_involved
from app.rules.words import short_date
from app.tables import contacts, deals, stage_entries


def packed(changes: Iterable[Change]) -> list[dict]:
    return [{key: value.isoformat() if isinstance(value, date) else value for key, value in asdict(change).items()} for change in changes]


def _unpacked(change: dict) -> Change:
    if change["field"] == "close_date":
        dates = {key: date.fromisoformat(change[key]) if change[key] else None for key in ("before", "after")}
        return Change(**{**change, **dates})
    return Change(**change)


def write(conn: Connection, deal_id: int, from_stage: str | None, to_stage: str, changes: Iterable[Change], today: date, at: datetime | None = None) -> int:
    values = dict(deal_id=deal_id, at=at or now(), on_date=today, from_stage=from_stage, to_stage=to_stage, changes=packed(changes))
    return conn.execute(insert(stage_entries).values(**values)).inserted_primary_key[0]


def rows(conn: Connection, deal_id: int):
    return conn.execute(select(stage_entries).where(stage_entries.c.deal_id == deal_id).order_by(stage_entries.c.id)).all()


def entry(row) -> Entry:
    return Entry(row.from_stage, row.to_stage, tuple(_unpacked(change) for change in row.changes))


def held_by_wins(conn: Connection, except_deal: int | None) -> set[int]:
    """Contacts who are customers through a deal that's won now, apart from the given one (W4)."""
    won = conn.execute(select(deals.c.id, deals.c.main_contact_id).where(deals.c.stage == stages.WON, deals.c.id != (except_deal or 0))).all()
    logs: dict[int, list[Entry]] = {deal.id: [] for deal in won}
    query = (
        select(stage_entries)
        .join(deals, deals.c.id == stage_entries.c.deal_id)
        .where(deals.c.stage == stages.WON, stage_entries.c.to_stage == stages.WON)
        .order_by(stage_entries.c.id)
    )
    for row in conn.execute(query):
        if row.deal_id in logs:
            logs[row.deal_id].append(entry(row))
    return set().union(*(contacts_involved(deal.main_contact_id, logs[deal.id]) for deal in won))


def title(row) -> str:
    return f"Moved from {row.from_stage} to {row.to_stage}" if row.from_stage else f"Added at {row.to_stage}"


def _say(change: Change, today: date) -> dict | None:
    if change.field == "place" or change.before == change.after:
        return None
    if change.field == "close_date":
        label = "Close date"
        before, after = (short_date(day, today) if day else "empty" for day in (change.before, change.after))
    elif change.field == "probability":
        label, before, after = "Probability", f"{change.before}%", f"{change.after}%"
    else:
        label, before, after = f"{change.name}'s status", change.before, change.after
    return {"what": label, "before": before, "after": after, "who": change.by}


def history(conn: Connection, deal_id: int, today: date) -> list[dict]:
    """H3: every move, newest first."""
    answer = []
    for row in reversed(rows(conn, deal_id)):
        said = [_say(change, today) for change in entry(row).changes]
        answer.append(
            {"id": row.id, "title": title(row), "on_date": row.on_date, "at": f"{row.at.isoformat()}Z", "who": YOU, "changes": [change for change in said if change]}
        )
    return answer


def forget_wins(conn: Connection, contact_ids: Iterable[int]) -> None:
    """G12: when the deal that made them a customer is gone, they simply are one."""
    left = set(contact_ids) - held_by_wins(conn, None)
    if left:
        conn.execute(contacts.update().where(contacts.c.id.in_(left)).values(status_before_win=None))
