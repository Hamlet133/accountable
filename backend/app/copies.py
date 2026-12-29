"""Copies of the database (S5, S7, S8). Apart from the address in `config.py`, this is the only file that knows
the database is SQLite."""

import os
import sqlite3
from contextlib import closing
from datetime import datetime
from pathlib import Path


def folder(database: Path) -> Path:
    return database.parent / "copies"


def _new_file(database: Path, moment: datetime) -> Path:
    """Named by date and time. Taking the name and making the file is one step, so none is ever overwritten."""
    folder(database).mkdir(parents=True, exist_ok=True)
    name = f"{database.stem} {moment:%Y-%m-%d %H.%M.%S}"
    number = 1
    while True:
        path = folder(database) / f"{name}{'' if number == 1 else f' ({number})'}{database.suffix}"
        try:
            path.open("x").close()
            return path
        except FileExistsError:
            number += 1


def keep_copy(database: Path) -> Path:
    """SQLite's own backup, which is right even while the app has the database open."""
    copy = _new_file(database, datetime.now())
    try:
        with closing(sqlite3.connect(database)) as source, closing(sqlite3.connect(copy)) as target:
            source.backup(target)
    except Exception:
        copy.unlink(missing_ok=True)
        raise
    return copy


def replace_with(database: Path, new: Path) -> None:
    """Swap in a finished database in one step, so there's never half of one."""
    os.replace(new, database)
