"""S5: clearing the sample data. What the salesperson's own records need stays, and stops counting as sample (G7)."""

from sqlalchemy import Connection, delete, func, select, update

from app.rules import stages
from app.rules.moves import contacts_involved
from app.rules.words import count, listed
from app.store import find, log
from app.store.deals import column, number_again
from app.tables import activities, contacts, deals, organizations, stage_entries

KINDS = (organizations, contacts, deals, activities)


def _staying(conn: Connection) -> dict:
    """Sample records that one of the salesperson's own depends on, directly or through another that stays."""
    rows = {table: {row.id: row for row in conn.execute(select(table))} for table in KINDS}
    stays: dict = {table: set() for table in KINDS}
    waiting = [(table, row) for table in KINDS for row in rows[table].values() if not row.is_sample]

    def needs(table, row):
        if table is contacts:
            return [(organizations, row.organization_id)]
        if table is deals:
            return [(organizations, row.organization_id), (contacts, row.main_contact_id)]
        if table is activities:
            return [(contacts, row.contact_id), (deals, row.deal_id)]
        return []

    while waiting:
        table, row = waiting.pop()
        for other, id in needs(table, row):
            needed = rows[other].get(id)
            if needed is not None and needed.is_sample and id not in stays[other]:
                stays[other].add(id)
                waiting.append((other, needed))
    names = {table: [rows[table][id].name for id in sorted(ids)] for table, ids in stays.items() if table is not activities}
    return {"ids": stays, "names": names}


FEW = 3
"""Up to this many staying records are named in the sentence. The screen lists more than that under it."""


def question(conn: Connection) -> dict:
    """How many sample records there are, which would stay, and the words of the question."""
    sample = sum(conn.execute(select(func.count()).select_from(table).where(table.c.is_sample)).scalar_one() for table in KINDS)
    if not sample:
        return {"count": 0, "going": 0, "staying": [], "listed": False, "message": ""}
    stays = _staying(conn)
    staying = [
        {"kind": find.SINGULAR[table.name], "name": name} for table in (organizations, contacts, deals) for name in stays["names"][table]
    ]
    going = sample - len(staying)
    parts = [f"{count(going, 'sample record')} will go, including any you've edited. Records you added stay. A copy of everything is kept first."]
    if len(staying) > FEW:
        parts.append(f"These {len(staying)} sample records stay too, because your own records need them:")
    elif staying:
        one = len(staying) == 1
        parts.append(f"{listed([record['name'] for record in staying])} {'stays' if one else 'stay'} too, because your own records need {'it' if one else 'them'}.")
    return {"count": sample, "going": going, "staying": staying, "listed": len(staying) > FEW, "message": " ".join(parts)}


def clear(conn: Connection) -> dict:
    going = question(conn)["going"]
    stays = _staying(conn)["ids"]
    gone = {
        table: [id for id in conn.execute(select(table.c.id).where(table.c.is_sample)).scalars() if id not in stays[table]] for table in KINDS
    }
    # A contact who stays keeps their status. If the sample deal that made them a customer goes, they simply are one.
    won = conn.execute(select(deals.c.id, deals.c.main_contact_id).where(deals.c.stage == stages.WON, deals.c.id.in_(gone[deals]))).all()
    released = set().union(*(contacts_involved(deal.main_contact_id, [log.entry(row) for row in log.rows(conn, deal.id)]) for deal in won))

    conn.execute(delete(activities).where(activities.c.id.in_(gone[activities])))
    conn.execute(delete(stage_entries).where(stage_entries.c.deal_id.in_(gone[deals])))
    conn.execute(delete(deals).where(deals.c.id.in_(gone[deals])))
    conn.execute(delete(contacts).where(contacts.c.id.in_(gone[contacts])))
    conn.execute(delete(organizations).where(organizations.c.id.in_(gone[organizations])))
    for table in KINDS:
        conn.execute(update(table).where(table.c.is_sample).values(is_sample=False))
    for stage in stages.STAGES:
        number_again(conn, column(conn, stage))
    log.forget_wins(conn, released)
    return {"message": f"Cleared {count(going, 'sample record')}."}
