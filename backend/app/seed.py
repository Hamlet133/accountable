"""`npm run seed`: replaces everything with fresh sample data (S7). Asks first, and keeps a copy."""

import sys
from contextlib import closing
from pathlib import Path

from filelock import Timeout

from app import config, copies, running
from app.db import Database
from app.sample.start import fill_if_new


def agreed() -> bool:
    try:
        answer = input("Type yes to go on, or anything else to stop: ")
    except EOFError:
        return False
    return answer.strip().lower() in ("yes", "y")


def main(arguments: list[str], database: Path | None = None) -> int:
    path = database or config.database_path()
    try:
        lock = running.hold(path)
    except Timeout:
        print("Accountable is running. Stop it first (Ctrl+C in its terminal), then try again. Nothing was changed.")
        return 1
    with lock:
        if path.exists():
            print("This replaces every record in Accountable, yours included, with fresh sample data.\nA copy of what's there now is kept first.")
            if "--yes" not in arguments and not agreed():
                print("Nothing was changed.")
                return 1
            print(f"Copy kept: {copies.keep_copy(path)}")
        # Built beside the old one, then swapped in. If anything goes wrong before that, the old one is untouched.
        new = path.with_name(f"{path.name}.new")
        new.unlink(missing_ok=True)
        with closing(Database(new)) as fresh:
            fill_if_new(fresh)
        copies.replace_with(path, new)
    print("Accountable now has fresh sample data. Start it with: npm run dev")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
