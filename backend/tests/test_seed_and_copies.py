"""S7 and S8, on a database that isn't the salesperson's."""

import shutil
import sqlite3
from contextlib import closing
from datetime import datetime

import pytest
from conftest import TODAY
from fastapi.testclient import TestClient

from app import copies, seed
from app.main import create_app

HEADERS = {"X-Today": TODAY.isoformat()}


def organizations(database):
    with closing(sqlite3.connect(database)) as conn:
        return [name for (name,) in conn.execute("select name from organizations order by id")]


@pytest.fixture
def used(database):
    """A database with one record of the salesperson's own, and the app stopped."""
    with TestClient(create_app(database), base_url="http://127.0.0.1", headers=HEADERS) as client:
        client.post("/api/sample/clear")
        client.post("/api/organizations", json={"name": "Mine"})
    shutil.rmtree(copies.folder(database))
    return database


def kept(database):
    return sorted(copies.folder(database).glob("*")) if copies.folder(database).exists() else []


@pytest.mark.parametrize("answer", ["no", "", "maybe"])
def test_asks_first_and_changes_nothing_without_a_yes(used, monkeypatch, capsys, answer):
    monkeypatch.setattr("builtins.input", lambda question: answer)
    assert seed.main([], used) == 1
    assert "Nothing was changed." in capsys.readouterr().out
    assert organizations(used) == ["Mine"] and kept(used) == []


def test_no_answer_counts_as_no(used, monkeypatch):
    def nobody(question):
        raise EOFError

    monkeypatch.setattr("builtins.input", nobody)
    assert seed.main([], used) == 1
    assert organizations(used) == ["Mine"]


def test_yes_replaces_everything_and_keeps_a_copy(used, monkeypatch, capsys):
    monkeypatch.setattr("builtins.input", lambda question: "yes")
    assert seed.main([], used) == 0
    assert len(organizations(used)) == 12 and "Mine" not in organizations(used)
    (copy,) = kept(used)
    assert organizations(copy) == ["Mine"] and str(copy) in capsys.readouterr().out
    assert [path.name for path in used.parent.glob("*.new")] == []


def test_yes_as_an_argument_skips_the_question_and_every_copy_is_kept(used, monkeypatch):
    monkeypatch.setattr("builtins.input", lambda question: pytest.fail("It asked"))
    for _ in range(3):
        assert seed.main(["--yes"], used) == 0
    assert len(kept(used)) == 3


def test_copies_made_in_the_same_second_do_not_overwrite_each_other(used, monkeypatch):
    class Clock(datetime):
        @classmethod
        def now(cls, tz=None):
            return cls(2026, 12, 26, 21, 30, 5)

    monkeypatch.setattr(copies, "datetime", Clock)
    names = {copies.keep_copy(used).name for _ in range(3)}
    assert names == {"test 2026-12-26 21.30.05.db", "test 2026-12-26 21.30.05 (2).db", "test 2026-12-26 21.30.05 (3).db"}


def test_a_copy_can_be_brought_back(used):
    """The steps in docs/STATUS.md: stop the app, put the copy in the database's place, start the app."""
    seed.main(["--yes"], used)
    (copy,) = kept(used)
    shutil.copy(copy, used)
    with TestClient(create_app(used), base_url="http://127.0.0.1", headers=HEADERS) as client:
        assert [row["name"] for row in client.get("/api/organizations").json()["rows"]] == ["Mine"]


def test_refuses_while_the_app_is_running(used, capsys):
    with TestClient(create_app(used), base_url="http://127.0.0.1", headers=HEADERS):
        assert seed.main(["--yes"], used) == 1
        assert "Stop it first" in capsys.readouterr().out
        assert organizations(used) == ["Mine"] and kept(used) == []
    assert seed.main(["--yes"], used) == 0


def test_a_failure_while_filling_leaves_the_old_database(used, monkeypatch):
    def broken(database):
        raise RuntimeError

    monkeypatch.setattr(seed, "fill_if_new", broken)
    with pytest.raises(RuntimeError):
        seed.main(["--yes"], used)
    assert organizations(used) == ["Mine"]
    monkeypatch.undo()
    assert seed.main(["--yes"], used) == 0


def test_a_first_reset_without_a_database(database, monkeypatch):
    monkeypatch.setattr("builtins.input", lambda question: pytest.fail("There's nothing to ask about"))
    assert seed.main([], database) == 0
    assert len(organizations(database)) == 12 and kept(database) == []


def test_clearing_keeps_a_copy(database):
    with TestClient(create_app(database), base_url="http://127.0.0.1", headers=HEADERS) as client:
        answer = client.post("/api/sample/clear").json()
        (copy,) = kept(database)
        assert answer["copy"] == str(copy) and len(organizations(copy)) == 12
        assert organizations(database) == []
