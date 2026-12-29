"""A database of the size in Q2: 500 organizations, 1,000 contacts, 500 deals and 5,000 activities.

`test_speed.py` times the answers with it. Run by itself, this makes one for `e2e/speed.spec.ts`, which times the screens.
"""

import sys
from datetime import date, timedelta
from pathlib import Path

from sqlalchemy import insert

from app.db import Database, now
from app.rules import stages
from app.sample import clear, start
from app.tables import activities, contacts, deals, organizations, stage_entries


def fill_large(database: Database, today: date) -> None:
    kept = {"created_on": today, "is_sample": False}

    def on(number):
        return today + timedelta(days=number)

    with database.change() as conn:
        conn.execute(insert(organizations), [{"id": n, "name": f"Organization {n}", **kept} for n in range(1, 501)])
        conn.execute(
            insert(contacts),
            [{"id": n, "name": f"Contact {n}", "organization_id": n % 500 + 1, "status": ("Lead", "Qualified", "Customer")[n % 3], **kept} for n in range(1, 1001)],
        )
        rows = []
        for n in range(1, 501):
            stage = stages.STAGES[n % 6]
            rows.append(
                {
                    "id": n, "name": f"Deal {n}", "organization_id": n, "main_contact_id": n, "stage": stage, "value": n * 100,
                    "probability": stages.USUAL_PROBABILITY[stage], "close_date": on(n % 90 - 60 if stages.is_open(stage) else -(n % 360)), "position": n // 6, **kept,
                }
            )
        conn.execute(insert(deals), rows)
        conn.execute(
            insert(stage_entries),
            [
                {"deal_id": n % 500 + 1, "at": now(), "on_date": on(-(n % 300)), "from_stage": "New", "to_stage": stages.STAGES[(n % 500 + 1) % 6], "changes": []}
                for n in range(2000)
            ],
        )
        conn.execute(
            insert(activities),
            [
                {
                    "type": "Call", "contact_id": n % 1000 + 1 if n % 2 else None, "deal_id": None if n % 2 else n % 500 + 1, "description": "Talked about the next step. " * 4,
                    "happened_on": on(-(n % 300)), "follow_up": "Call again" if n % 4 < 2 else None, "due_on": on(n % 60 - 20) if n % 4 < 2 else None,
                    "done_on": on(-1) if n % 8 < 2 else None, "created_at": now(), **kept,
                }
                for n in range(5000)
            ],
        )


if __name__ == "__main__":
    made = Database(Path(sys.argv[1]))
    start.fill_if_new(made)
    with made.change() as change:
        clear.clear(change)
    fill_large(made, date.today())
    made.close()
