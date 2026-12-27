"""Timelines, recent activity, and a record's follow-ups still to do (A4, F6, R1 to R4)."""

from datetime import date

from sqlalchemy import Connection, false, func, or_, select

from app.rules.next_steps import due_words
from app.rules.words import short_date
from app.store import log
from app.tables import activities, contacts, deals, organizations, stage_entries

_deal_contacts = contacts.alias("deal_contacts")
_deal_organizations = organizations.alias("deal_organizations")
_day = func.coalesce(activities.c.happened_on, activities.c.created_on)
_WITH = {"Call": "Call with", "Email": "Email to", "Note": "Note on"}


def _activities():
    """Activities, with the names of whoever they're about."""
    return select(
        activities,
        _day.label("day"),
        contacts.c.name.label("contact"),
        organizations.c.name.label("organization"),
        deals.c.name.label("deal"),
        _deal_contacts.c.name.label("deal_contact"),
        _deal_organizations.c.name.label("deal_organization"),
    ).select_from(
        activities.outerjoin(contacts, contacts.c.id == activities.c.contact_id)
        .outerjoin(organizations, organizations.c.id == contacts.c.organization_id)
        .outerjoin(deals, deals.c.id == activities.c.deal_id)
        .outerjoin(_deal_contacts, _deal_contacts.c.id == deals.c.main_contact_id)
        .outerjoin(_deal_organizations, _deal_organizations.c.id == deals.c.organization_id)
    )


def _entries():
    return select(stage_entries, deals.c.name.label("deal"), organizations.c.name.label("organization")).select_from(
        stage_entries.join(deals, deals.c.id == stage_entries.c.deal_id).join(organizations, organizations.c.id == deals.c.organization_id)
    )


def _follow_up(row, today: date) -> dict | None:
    if not row.follow_up:
        return None
    done = f"Done {short_date(row.done_on, today)}" if row.done_on else None
    return {
        "what": row.follow_up,
        "due_on": row.due_on,
        "done": row.done_on is not None,
        "overdue": row.done_on is None and row.due_on < today,
        "reason": done or due_words(row.due_on, today),
    }


def _activity(row, today: date) -> dict:
    on_deal = row.deal_id is not None
    who = row.deal_contact if on_deal else row.contact
    return {
        "kind": "activity",
        "id": row.id,
        "type": row.type,
        "title": f"{_WITH[row.type]} {who or row.deal}" if row.description else "Next step added",
        "description": row.description,
        "day": row.day,
        "happened_on": row.happened_on,
        "follow_up": _follow_up(row, today),
        "about": {
            "kind": "deals" if on_deal else "contacts",
            "id": row.deal_id if on_deal else row.contact_id,
            "name": row.deal if on_deal else row.contact,
            "organization": row.deal_organization if on_deal else row.organization,
        },
    }


def _entry(row) -> dict:
    return {
        "kind": "stage",
        "id": row.id,
        "type": None,
        "title": log.title(row),
        "description": None,
        "day": row.on_date,
        "happened_on": None,
        "follow_up": None,
        "about": {"kind": "deals", "id": row.deal_id, "name": row.deal, "organization": row.organization},
    }


def _merged(conn: Connection, today: date, activity_query, entry_query) -> list[dict]:
    """R4: newest first. On one day, the one written down last comes first."""
    found = [((row.day, row.created_at, row.id), _activity(row, today)) for row in conn.execute(activity_query)]
    found += [((row.on_date, row.at, row.id), _entry(row)) for row in conn.execute(entry_query)]
    found.sort(key=lambda pair: pair[0], reverse=True)
    return [item for _, item in found]


def of(conn: Connection, today: date, contact_ids: list[int], deal_ids: list[int]) -> list[dict]:
    """Everything that has happened with any of these contacts and deals."""
    about = or_(
        activities.c.contact_id.in_(contact_ids) if contact_ids else false(),
        activities.c.deal_id.in_(deal_ids) if deal_ids else false(),
    )
    moved = stage_entries.c.deal_id.in_(deal_ids) if deal_ids else false()
    return _merged(conn, today, _activities().where(about), _entries().where(moved))


def recent(conn: Connection, today: date, number: int = 8) -> list[dict]:
    """F6."""
    logged = _activities().order_by(_day.desc(), activities.c.created_at.desc(), activities.c.id.desc()).limit(number)
    moved = _entries().order_by(stage_entries.c.on_date.desc(), stage_entries.c.at.desc(), stage_entries.c.id.desc()).limit(number)
    return _merged(conn, today, logged, moved)[:number]


def to_do(conn: Connection, today: date, *where) -> list[dict]:
    """A record's own follow-ups still to do, soonest first."""
    still = (activities.c.follow_up.is_not(None), activities.c.done_on.is_(None))
    query = _activities().where(*still, *where).order_by(activities.c.due_on, activities.c.id)
    return [_activity(row, today) for row in conn.execute(query)]
