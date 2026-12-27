import atexit
import os
import shutil
import tempfile
from datetime import date, timedelta
from pathlib import Path

import pytest

# Before anything from the app is imported: tests never open the salesperson's own database.
_folder = tempfile.mkdtemp(prefix="accountable-tests-")
atexit.register(shutil.rmtree, _folder, ignore_errors=True)
os.environ["ACCOUNTABLE_DB"] = str(Path(_folder) / "unused.db")

from fastapi.testclient import TestClient  # noqa: E402
from sqlalchemy import insert, select  # noqa: E402

from app import config  # noqa: E402
from app.db import Database  # noqa: E402
from app.main import create_app  # noqa: E402
from app.sample import start  # noqa: E402
from app.tables import metadata, settings  # noqa: E402

TODAY = date(2026, 12, 26)


def day(offset: int) -> str:
    return (TODAY + timedelta(days=offset)).isoformat()


class Api:
    """The app, called the way the screens call it. A refusal fails the test unless `refused` is used."""

    def __init__(self, client: TestClient):
        self.client = client
        self.today = TODAY

    @property
    def database(self):
        return self.client.app.state.database

    def call(self, method, address, body=None):
        return self.client.request(method, f"/api/{address}", json=body, headers={"X-Today": self.today.isoformat()})

    def _ok(self, *request):
        answer = self.call(*request)
        assert answer.status_code < 300, answer.text
        return answer.json()

    def get(self, address):
        return self._ok("GET", address)

    def post(self, address, **body):
        return self._ok("POST", address, body)

    def put(self, address, **body):
        return self._ok("PUT", address, body)

    def delete(self, address):
        return self._ok("DELETE", address)

    def refused(self, method, address, code=422, **body):
        answer = self.call(method, address, body or None)
        assert answer.status_code == code, answer.text
        return answer.json()

    # Short ways to add records.

    def organization(self, name="Harbor Lane", **fields):
        return self.post("organizations", name=name, **fields)["id"]

    def contact(self, name="Dana Reyes", **fields):
        return self.post("contacts", name=name, **fields)["id"]

    def deal(self, name="Website", organization=None, **fields):
        return self.post("deals", name=name, organization_id=organization or self.organization(), **fields)["id"]

    def step(self, what="Call", due=0, **on):
        return self.post("activities", follow_up=what, due_on=day(due), **on)["id"]

    def everything(self) -> dict:
        """Every row of every table, to see that nothing changed."""
        with self.database.read() as conn:
            return {table.name: [tuple(row) for row in conn.execute(select(table).order_by(*table.primary_key))] for table in metadata.sorted_tables}

    def leftovers(self) -> list:
        """Links that lead nowhere. SQLite doesn't look for these by itself."""
        found = []
        with self.database.read() as conn:
            for table in metadata.sorted_tables:
                for key in table.foreign_keys:
                    known = set(conn.execute(select(key.column)).scalars())
                    used = conn.execute(select(key.parent).where(key.parent.is_not(None))).scalars()
                    found += [(table.name, key.parent.name, id) for id in used if id not in known]
        return found


@pytest.fixture
def database(tmp_path: Path) -> Path:
    path = tmp_path / "test.db"
    assert config.salespersons_folder() not in path.parents, "Tests must not use the salesperson's folder"
    return path


@pytest.fixture(scope="session")
def ready_made(tmp_path_factory) -> dict[str, Path]:
    """A database with sample data and an empty one, made once by the app itself. Each test gets a copy."""
    folder = tmp_path_factory.mktemp("ready-made")
    with pytest.MonkeyPatch.context() as patch:
        # The sample data is filled for the tests' own date, whatever today is on this computer.
        patch.setattr(start, "date", type("Fixed", (date,), {"today": classmethod(lambda cls: TODAY)}))
        with TestClient(create_app(folder / "sample.db")):
            pass
    empty = Database(folder / "empty.db")
    with empty.change() as conn:
        conn.execute(insert(settings).values(key=start.FILLED, value="2026-01-01"))
    empty.close()
    return {"sample": folder / "sample.db", "empty": folder / "empty.db"}


@pytest.fixture
def client(database: Path, ready_made):
    """The app with fresh sample data."""
    shutil.copy(ready_made["sample"], database)
    with TestClient(create_app(database), base_url="http://127.0.0.1:8000") as client:
        yield client


@pytest.fixture
def sample(client) -> Api:
    return Api(client)


@pytest.fixture
def api(database: Path, ready_made):
    """The app with an empty database, as it is after clearing."""
    shutil.copy(ready_made["empty"], database)
    with TestClient(create_app(database), base_url="http://127.0.0.1:8000") as client:
        yield Api(client)
