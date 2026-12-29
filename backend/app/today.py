"""Q5: today is the date where the salesperson is. The browser sends it with every request."""

from datetime import date
from typing import Annotated

from fastapi import Depends, Header

from app.refused import Refused


def read_today(x_today: Annotated[str | None, Header()] = None) -> date:
    try:
        return date.fromisoformat(x_today or "")
    except ValueError:
        raise Refused("The browser didn't say what today's date is. Refresh the page, then try again.", status=400) from None


Today = Annotated[date, Depends(read_today)]
