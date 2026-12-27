"""S6: only a new database is filled with sample data. A cleared one stays clear."""

from datetime import date

from sqlalchemy import insert, select

from app.db import Database
from app.sample.fill import fill
from app.tables import settings

FILLED = "filled_on"


def fill_if_new(database: Database) -> bool:
    """The one place, with `npm run seed`, that uses the computer's own date (Q5)."""
    with database.change() as conn:
        if conn.execute(select(settings.c.value).where(settings.c.key == FILLED)).first():
            return False
        today = date.today()
        fill(conn, today)
        conn.execute(insert(settings).values(key=FILLED, value=today.isoformat()))
        return True
