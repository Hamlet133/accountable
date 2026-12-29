"""Filling a database with the sample data. `build` works out every record from a date, and touches no database.

Each deal is taken through its stages by the same rules the app uses, so its log always agrees with its stage.
"""

from collections import defaultdict
from dataclasses import replace
from datetime import UTC, date, datetime, time, timedelta

from sqlalchemy import Connection, insert

from app.rules import moves, stages
from app.sample.data import CONTACTS, DEALS, ORGANIZATIONS, WITH_CONTACTS
from app.store import log
from app.tables import activities, contacts, deals, organizations, stage_entries


def _slug(name: str) -> str:
    return "".join(character for character in name.lower() if character.isascii() and character.isalnum())


def _email(name: str) -> str:
    return f"{'.'.join(name.lower().split())}@example.com"


def _moment(day: date, minutes: int) -> datetime:
    """Some time that working day, where the computer is, kept in UTC like every exact time."""
    return datetime.combine(day, time(9)).astimezone(UTC).replace(tzinfo=None) + timedelta(minutes=minutes % 480)


def build(today: date) -> dict:
    """Every sample record, as rows for each table."""

    def day(offset: int) -> date:
        return today + timedelta(days=offset)

    organization_ids = {key: number for number, key in enumerate(ORGANIZATIONS, start=1)}
    contact_ids = {key: number for number, key in enumerate(CONTACTS, start=1)}

    # The first time each one is heard of, so nothing happens before its record was added.
    first_day: dict = defaultdict(lambda: -30)
    for _, organization, contact, _, _, path, _, happened in DEALS:
        earliest = min(path[0][1], *(offset for _, offset, _ in happened)) if happened else path[0][1]
        for key in (organization, contact):
            first_day[key] = min(first_day[key], earliest)
    for contact, _, offset, _, _ in WITH_CONTACTS:
        first_day[contact] = min(first_day[contact], offset)
    for key, (_, organization, _, _) in CONTACTS.items():
        if organization:
            first_day[organization] = min(first_day[organization], first_day[key])

    organization_rows = [
        {
            "id": organization_ids[key], "name": name, "industry": industry, "notes": notes,
            "website": f"{_slug(name)}.example.com", "created_on": day(first_day[key]), "is_sample": True,
        }
        for key, (name, industry, notes) in ORGANIZATIONS.items()
    ]
    people = {contact_ids[key]: moves.Contact(contact_ids[key], name, status) for key, (name, _, _, status) in CONTACTS.items()}

    # Every move of every deal, oldest first, because a contact's first win is the one that changes their status.
    steps = sorted((offset, number, place) for number, deal in enumerate(DEALS) for place, (_, offset) in enumerate(deal[5]))
    state: dict[int, moves.Deal] = {}
    logs: dict[int, list[moves.Entry]] = defaultdict(list)
    entry_rows = []
    for offset, number, place in steps:
        _, organization, contact, _, close, path, _, _ = DEALS[number]
        stage, adding = path[place][0], place == 0
        now = state.get(number) or moves.Deal(None, 0, None, contact_ids[contact], ORGANIZATIONS[organization][0])
        outcome = moves.decide(now, stage, day(offset), logs[number], people, typed_close_date=day(close) if adding else moves.SAME)
        for person in outcome.contacts:
            people[person.id] = person
        state[number] = replace(now, stage=outcome.stage, probability=outcome.probability, close_date=outcome.close_date)
        logs[number].append(moves.Entry(now.stage, stage, tuple(outcome.changes)))
        entry_rows.append(
            {
                "deal_id": number + 1, "at": _moment(day(offset), number * 13 + 60), "on_date": day(offset),
                "from_stage": now.stage, "to_stage": stage, "changes": log.packed(outcome.changes),
            }
        )

    # On the board, open deals are in the order above, and closed ones have the latest at the top.
    order = sorted(range(len(DEALS)), key=lambda number: number if stages.is_open(state[number].stage) else -state[number].close_date.toordinal())
    places: dict[int, int] = {}
    used: dict[str, int] = defaultdict(int)
    for number in order:
        stage = state[number].stage
        places[number], used[stage] = used[stage], used[stage] + 1

    deal_rows, activity_rows = [], []

    def activity(type_, offset, description, next_step=None, *, contact=None, deal=None, minutes=0):
        happened = day(offset)
        activity_rows.append(
            {
                "type": type_, "contact_id": contact, "deal_id": deal, "description": description,
                "happened_on": happened if description else None,
                "follow_up": next_step[0] if next_step else None, "due_on": day(next_step[1]) if next_step else None, "done_on": None,
                "created_at": _moment(happened, minutes), "created_on": happened, "is_sample": True,
            }
        )

    for number, (name, organization, contact, value, _, path, next_step, happened) in enumerate(DEALS):
        id = number + 1
        deal_rows.append(
            {
                "id": id, "name": name, "organization_id": organization_ids[organization], "main_contact_id": contact_ids[contact],
                "stage": state[number].stage, "value": value, "probability": state[number].probability, "close_date": state[number].close_date,
                "position": places[number], "created_on": day(path[0][1]), "is_sample": True,
            }
        )
        # The next step belongs to the last thing that happened, or stands alone when nothing has yet.
        for place, (type_, offset, text) in enumerate(happened):
            last = place == len(happened) - 1
            activity(type_, offset, text, next_step if last else None, deal=id, minutes=number * 17)
        if next_step and not happened:
            activity("Note", path[0][1], None, next_step, deal=id, minutes=number * 17)
    for number, (contact, type_, offset, text, next_step) in enumerate(WITH_CONTACTS):
        activity(type_, offset, text, next_step, contact=contact_ids[contact], minutes=number * 23)

    contact_rows = [
        {
            "id": contact_ids[key], "name": name, "email": _email(name), "phone": f"(206) 555-{100 + contact_ids[key]:04d}", "job_title": job,
            "organization_id": organization_ids.get(organization), "status": people[contact_ids[key]].status,
            "status_before_win": people[contact_ids[key]].status_before_win, "created_on": day(first_day[key]), "is_sample": True,
        }
        for key, (name, organization, job, _) in CONTACTS.items()
    ]
    return {organizations: organization_rows, contacts: contact_rows, deals: deal_rows, stage_entries: entry_rows, activities: activity_rows}


def fill(conn: Connection, today: date) -> None:
    """Into empty tables. The numbers above become the records' ids."""
    for table, rows in build(today).items():
        conn.execute(insert(table), rows)
