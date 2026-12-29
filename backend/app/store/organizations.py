from datetime import date

from sqlalchemy import Connection, case, delete, func, insert, select, update

from app.refused import Refused
from app.rules import stages
from app.rules.checks import website_link
from app.rules.words import count
from app.store import contacts as contact_store
from app.store import deals as deal_store
from app.store import find, timeline
from app.tables import contacts, deals, organizations


def _figures(conn: Connection) -> dict[int, dict]:
    is_open = deals.c.stage.in_(stages.OPEN)
    query = select(
        deals.c.organization_id,
        func.sum(case((is_open, 1), else_=0)).label("open_deals"),
        func.sum(case((is_open, func.coalesce(deals.c.value, 0)), else_=0)).label("open_value"),
    ).group_by(deals.c.organization_id)
    people = select(contacts.c.organization_id, func.count().label("contacts")).group_by(contacts.c.organization_id)
    answer: dict[int, dict] = {}
    for row in conn.execute(query):
        answer.setdefault(row.organization_id, {}).update(open_deals=int(row.open_deals), open_value=int(row.open_value))
    for row in conn.execute(people):
        answer.setdefault(row.organization_id, {}).update(contacts=row.contacts)
    return answer


def _shape(row, figures: dict) -> dict:
    return {
        "id": row.id,
        "name": row.name,
        "website": row.website,
        "website_link": website_link(row.website),
        "industry": row.industry,
        "notes": row.notes,
        "contacts": 0,
        "open_deals": 0,
        "open_value": 0,
        **figures.get(row.id, {}),
    }


def table(conn: Connection) -> dict:
    figures = _figures(conn)
    rows = [_shape(row, figures) for row in conn.execute(select(organizations).order_by(func.lower(organizations.c.name), organizations.c.id))]
    return {
        "rows": rows,
        "figures": [
            {"label": "In total", "value": len(rows), "kind": "count"},
            {"label": "With open deals", "value": sum(row["open_deals"] > 0 for row in rows), "kind": "count"},
        ],
    }


def page(conn: Connection, id: int, today: date) -> dict:
    row = find.one(conn, organizations, id)
    people = contact_store.rows(conn, contacts.c.organization_id == id)
    sales = deal_store.rows(conn, today, deals.c.organization_id == id)
    return {
        **_shape(row, _figures(conn)),
        "people": people,
        "deals": sales,
        "timeline": timeline.of(conn, today, [person["id"] for person in people], [deal["id"] for deal in sales]),
    }


def add(conn: Connection, fields: dict, today: date) -> int:
    return conn.execute(insert(organizations).values(**fields, created_on=today, is_sample=False)).inserted_primary_key[0]


def edit(conn: Connection, id: int, fields: dict) -> None:
    find.one(conn, organizations, id)
    conn.execute(update(organizations).where(organizations.c.id == id).values(**fields))


def deletion(conn: Connection, id: int) -> dict:
    """T7. What deleting would do, in words, before anything is deleted."""
    row = find.one(conn, organizations, id)
    linked = conn.execute(select(deals.c.id, deals.c.name).where(deals.c.organization_id == id).order_by(deals.c.name)).all()
    if linked:
        them = "that deal" if len(linked) == 1 else "those deals"
        return {
            "title": f"{row.name} can't be deleted yet",
            "message": f"It has {count(len(linked), 'deal')}. Delete {them}, or move {'it' if len(linked) == 1 else 'them'} to another organization first.",
            "allowed": False,
            "deals": [find.ref(deal.id, deal.name) for deal in linked],
        }
    people = conn.execute(select(func.count()).select_from(contacts).where(contacts.c.organization_id == id)).scalar_one()
    kept = f" Its {count(people, 'contact')} {'stays' if people == 1 else 'stay'}, without an organization." if people else ""
    return {"title": f"Delete {row.name}?", "message": f"This can't be undone.{kept}", "allowed": True, "deals": []}


def remove(conn: Connection, id: int) -> None:
    answer = deletion(conn, id)
    if not answer["allowed"]:
        raise Refused(f"{answer['title']}. {answer['message']}", status=409)
    conn.execute(update(contacts).where(contacts.c.organization_id == id).values(organization_id=None))
    conn.execute(delete(organizations).where(organizations.c.id == id))
