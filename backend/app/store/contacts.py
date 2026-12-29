from datetime import date

from sqlalchemy import Connection, delete, func, insert, select, update

from app.rules.words import count
from app.store import deals as deal_store
from app.store import find, timeline
from app.tables import activities, contacts, deals, organizations


def _shape(row) -> dict:
    return {
        "id": row.id,
        "name": row.name,
        "email": row.email,
        "phone": row.phone,
        "job_title": row.job_title,
        "status": row.status,
        "organization": find.ref(row.organization_id, row.organization),
    }


def rows(conn: Connection, *where) -> list[dict]:
    query = (
        select(contacts, organizations.c.name.label("organization"))
        .select_from(contacts.outerjoin(organizations, organizations.c.id == contacts.c.organization_id))
        .where(*where)
        .order_by(func.lower(contacts.c.name), contacts.c.id)
    )
    return [_shape(row) for row in conn.execute(query)]


def table(conn: Connection) -> dict:
    people = rows(conn)
    return {
        "rows": people,
        "figures": [
            {"label": "Leads", "value": sum(person["status"] == "Lead" for person in people), "kind": "count"},
            {"label": "Customers", "value": sum(person["status"] == "Customer" for person in people), "kind": "count"},
        ],
    }


def page(conn: Connection, id: int, today: date) -> dict:
    find.one(conn, contacts, id)
    sales = deal_store.rows(conn, today, deals.c.main_contact_id == id)
    return {
        **rows(conn, contacts.c.id == id)[0],
        "deals": sales,
        "next_steps": timeline.to_do(conn, today, activities.c.contact_id == id),
        "timeline": timeline.of(conn, today, [id], [deal["id"] for deal in sales]),
    }


def add(conn: Connection, fields: dict, today: date) -> int:
    find.linked(conn, organizations, fields.get("organization_id"), "organization_id")
    return conn.execute(insert(contacts).values(**fields, created_on=today, is_sample=False)).inserted_primary_key[0]


def edit(conn: Connection, id: int, fields: dict) -> None:
    before = find.one(conn, contacts, id)
    if fields.get("organization_id") != before.organization_id:
        find.linked(conn, organizations, fields.get("organization_id"), "organization_id")
    if fields["status"] != before.status:
        # W4: a status changed by hand stays, so there's nothing left to go back to.
        fields = {**fields, "status_before_win": None}
    conn.execute(update(contacts).where(contacts.c.id == id).values(**fields))


def deletion(conn: Connection, id: int) -> dict:
    row = find.one(conn, contacts, id)
    logged = conn.execute(select(func.count()).select_from(activities).where(activities.c.contact_id == id)).scalar_one()
    linked = conn.execute(select(func.count()).select_from(deals).where(deals.c.main_contact_id == id)).scalar_one()
    parts = ["This can't be undone."]
    if logged:
        parts.append(f"The {count(logged, 'activity', 'activities')} logged on them {'goes' if logged == 1 else 'go'} too.")
    if linked:
        parts.append(f"Their {count(linked, 'deal')} {'stays' if linked == 1 else 'stay'}, without a main contact.")
    return {"title": f"Delete {row.name}?", "message": " ".join(parts), "allowed": True, "deals": []}


def remove(conn: Connection, id: int) -> None:
    find.one(conn, contacts, id)
    conn.execute(delete(activities).where(activities.c.contact_id == id))
    conn.execute(update(deals).where(deals.c.main_contact_id == id).values(main_contact_id=None))
    conn.execute(delete(contacts).where(contacts.c.id == id))
