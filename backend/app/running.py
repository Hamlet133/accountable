"""Knowing whether the app is running, with a lock file beside the database.

The system lets go of the lock if the app crashes, so a leftover file never counts as running.
"""

from pathlib import Path

from filelock import FileLock, Timeout


def _lock(database: Path) -> FileLock:
    database.parent.mkdir(parents=True, exist_ok=True)
    return FileLock(database.with_name(database.name + ".lock"))


def hold(database: Path, wait: float = 0) -> FileLock:
    """Take the lock, or raise `Timeout` if another copy of the app has it."""
    lock = _lock(database)
    lock.acquire(timeout=wait)
    return lock


def is_running(database: Path) -> bool:
    try:
        hold(database).release()
    except Timeout:
        return True
    return False
