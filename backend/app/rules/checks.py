"""What a record needs before it can be saved, and what a website opens."""

from datetime import date
from urllib.parse import urlsplit

from app.refused import Refused

STATUSES = ("Lead", "Qualified", "Customer")
ACTIVITY_TYPES = ("Note", "Call", "Email")


def activity(description: str | None, happened_on: date | None, follow_up: str | None, due_on: date | None, today: date) -> None:
    """A1, A2 and A3."""
    if due_on and not follow_up:
        raise Refused("Say what to do by that day.", "follow_up")
    if not description and not follow_up:
        raise Refused("Say what happened, or what to do next.", "description")
    if description and happened_on is None:
        raise Refused("Choose the day it happened.", "happened_on")
    if happened_on and happened_on > today:
        raise Refused("This can't have happened in the future. Choose today or an earlier day, or make it a next step.", "happened_on")
    if follow_up and due_on is None:
        raise Refused("Choose the day the next step is due.", "due_on")


def website_link(website: str | None) -> str | None:
    """Q4: the address a website opens, or none. Only http and https addresses open."""
    if not website:
        return None
    text = website.strip()
    if "://" not in text:
        text = f"https://{text}"
    try:
        parts = urlsplit(text)
        valid = parts.scheme in ("http", "https") and parts.hostname and "." in parts.hostname and not parts.username
        parts.port  # Raises when what follows the colon isn't a number, as in "javascript:alert(1)".
    except ValueError:
        return None
    return text if valid and not any(character.isspace() for character in text) else None
