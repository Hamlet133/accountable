"""Settings: where the database is, and the address the app answers on."""

import os
from pathlib import Path

# Q4: only this computer can reach the app. Nothing else in the project sets a host.
HOST = "127.0.0.1"

PROJECT = Path(__file__).resolve().parents[2]
BUILT_FRONTEND = PROJECT / "frontend" / "dist"


def salespersons_folder() -> Path:
    """S1: outside the project, so records survive a fresh download of it."""
    return Path.home() / "Accountable"


def database_path() -> Path:
    chosen = os.environ.get("ACCOUNTABLE_DB")
    return Path(chosen) if chosen else salespersons_folder() / "accountable.db"


def database_url(path: Path) -> str:
    return f"sqlite:///{path.as_posix()}"


def port() -> int:
    return int(os.environ.get("ACCOUNTABLE_PORT", "8000"))
