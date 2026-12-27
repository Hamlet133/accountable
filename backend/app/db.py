"""Opening the database. Everything that reads or changes it goes through one of the two functions below."""

from contextlib import contextmanager
from datetime import UTC, datetime
from pathlib import Path
from threading import RLock

from sqlalchemy import create_engine

from app.config import database_url
from app.tables import metadata


class Database:
    def __init__(self, path: Path):
        self.path = path
        path.parent.mkdir(parents=True, exist_ok=True)
        self.engine = create_engine(database_url(path))
        # Two changes at once can silently lose one, so they take turns. Reading waits its turn as well, which
        # keeps the figures of one answer from the same moment.
        self.turn = RLock()
        metadata.create_all(self.engine)

    @contextmanager
    def read(self):
        with self.turn, self.engine.connect() as connection:
            yield connection

    @contextmanager
    def change(self):
        """K4: everything inside is saved, or nothing is."""
        with self.turn, self.engine.begin() as connection:
            yield connection

    def close(self) -> None:
        self.engine.dispose()


def now() -> datetime:
    """The exact time, in UTC. Only ever used to put things in order."""
    return datetime.now(UTC).replace(tzinfo=None)
