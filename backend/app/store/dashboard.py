"""Everything the dashboard shows, in one answer, so its parts always agree."""

from dataclasses import asdict
from datetime import date

from sqlalchemy import Connection, or_, select

from app.rules import figures, stages
from app.rules.next_steps import Deal, FollowUp, Item, next_steps
from app.store import deals as deal_store
from app.store import timeline
from app.tables import activities, contacts, deals, organizations


def _item(item: Item) -> dict:
    return asdict(item)


def _next_steps(conn: Connection, today: date):
    waiting = (activities.c.follow_up.is_not(None), activities.c.done_on.is_(None))
    on_deals = select(activities.c.deal_id).where(*waiting, activities.c.deal_id.is_not(None))
    query = (
        select(deals, organizations.c.name.label("organization"), contacts.c.name.label("contact"))
        .select_from(deals.join(organizations, organizations.c.id == deals.c.organization_id).outerjoin(contacts, contacts.c.id == deals.c.main_contact_id))
        .where(or_(deals.c.stage.in_(stages.OPEN), deals.c.id.in_(on_deals)))
    )
    sales = {row.id: Deal(row.id, row.name, row.stage, row.value, row.close_date, row.organization, row.contact) for row in conn.execute(query)}
    steps = (
        select(activities, contacts.c.name.label("contact"), organizations.c.name.label("organization"))
        .select_from(activities.outerjoin(contacts, contacts.c.id == activities.c.contact_id).outerjoin(organizations, organizations.c.id == contacts.c.organization_id))
        .where(*waiting)
    )
    follow_ups = [
        FollowUp(row.id, row.follow_up, row.due_on, sales.get(row.deal_id), row.contact_id, row.contact, row.organization) for row in conn.execute(steps)
    ]
    return next_steps(list(sales.values()), follow_ups, today)


def dashboard(conn: Connection, today: date) -> dict:
    steps = _next_steps(conn, today)
    return {
        "summary": steps.summary,
        "first": _item(steps.first) if steps.first else None,
        "beside": [_item(item) for item in steps.beside],
        "groups": [{"name": name, "items": [_item(item) for item in items]} for name, items in steps.groups],
        "later": [_item(item) for item in steps.later],
        "upcoming": _item(steps.upcoming) if steps.upcoming else None,
        "sunburst": {"items": [_item(item) for item in steps.sunburst], "total": len(steps.items), "largest": steps.largest},
        "figures": deal_store.open_figures(conn),
        "funnel": [asdict(step) for step in figures.funnel(deal_store.for_figures(conn))],
        "recent": timeline.recent(conn, today),
        "has_deals": conn.execute(select(deals.c.id).limit(1)).first() is not None,
        "has_contacts": conn.execute(select(contacts.c.id).limit(1)).first() is not None,
    }
