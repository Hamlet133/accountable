"""What the screens send. Text is trimmed, and an empty field means nothing is there."""

from datetime import date
from typing import Annotated, Literal

from pydantic import BaseModel, BeforeValidator, ConfigDict, Field, model_validator

from app.rules.checks import ACTIVITY_TYPES, STATUSES
from app.rules.stages import STAGES


def _tidy(value):
    if isinstance(value, str):
        value = value.strip()
    return None if value == "" else value


def text(limit: int):
    return Annotated[Annotated[str, Field(max_length=limit)] | None, BeforeValidator(_tidy)]


def required(what: str, limit: int = 200):
    def check(value):
        value = _tidy(value)
        if value is None:
            raise ValueError(what)
        return value

    return Annotated[str, BeforeValidator(check), Field(max_length=limit)]


def _email(value):
    value = _tidy(value)
    if isinstance(value, str) and (value.count("@") != 1 or value.startswith("@") or value.endswith("@") or " " in value):
        raise ValueError("Check the email address. It should look like name@example.com.")
    return value


def _value(value):
    value = _tidy(value)
    if value is not None and (isinstance(value, bool) or not isinstance(value, int) or not 0 <= value <= 1_000_000_000):
        raise ValueError("Enter whole dollars, from 0 to 1,000,000,000.")
    return value


def _percent(value):
    value = _tidy(value)
    if value is not None and (isinstance(value, bool) or not isinstance(value, int) or not 0 <= value <= 100):
        raise ValueError("Enter a whole percentage from 0 to 100.")
    return value


def _day(value):
    value = _tidy(value)
    if value is None or isinstance(value, date):
        return value
    try:
        return date.fromisoformat(value)
    except (TypeError, ValueError):
        raise ValueError("Enter a date, such as 2026-12-28.") from None


Name = required("Give it a name.")
Day = Annotated[date | None, BeforeValidator(_day)]
Email = Annotated[Annotated[str, Field(max_length=300)] | None, BeforeValidator(_email)]
Dollars = Annotated[int | None, BeforeValidator(_value)]
Percent = Annotated[int | None, BeforeValidator(_percent)]


class Shape(BaseModel):
    model_config = ConfigDict(extra="forbid")


class Organization(Shape):
    name: Name
    website: text(300) = None
    industry: text(200) = None
    notes: text(20_000) = None


class NewContact(Shape):
    name: Name
    email: Email = None
    phone: text(100) = None
    job_title: text(200) = None


class Contact(NewContact):
    organization_id: int | None = None
    status: Literal[STATUSES] = "Lead"


class NextStep(Shape):
    follow_up: required("Say what to do.", 300)
    due_on: Day = None

    @model_validator(mode="after")
    def has_a_date(self):
        if self.due_on is None:
            raise ValueError("Choose the day the next step is due.")
        return self


class Deal(Shape):
    name: Name
    organization_id: int | None = None
    main_contact_id: int | None = None
    stage: Literal[STAGES] = "New"
    value: Dollars = None
    probability: Percent = None
    """None is the stage's usual one."""
    close_date: Day = None
    new_organization: Organization | None = None
    new_contact: NewContact | None = None

    def record(self) -> dict:
        return self.model_dump(include={"name", "organization_id", "main_contact_id", "value"})

    def rest(self) -> dict:
        return {
            "stage": self.stage,
            "probability": self.probability,
            "close_date": self.close_date,
            "new_organization": self.new_organization.model_dump() if self.new_organization else None,
            "new_contact": self.new_contact.model_dump() if self.new_contact else None,
        }


class NewDeal(Deal):
    next_step: NextStep | None = None


class Move(Shape):
    stage: Literal[STAGES]
    above: int | None = None
    """The deal it should sit above. None is the bottom, and leaving it out is the top (P6)."""


class Undo(Shape):
    entry_id: int


class ActivityFields(Shape):
    type: Literal[ACTIVITY_TYPES] = "Note"
    description: text(20_000) = None
    happened_on: Day = None
    follow_up: text(300) = None
    due_on: Day = None


class NewActivity(ActivityFields):
    contact_id: int | None = None
    deal_id: int | None = None


class NewDate(Shape):
    due_on: Annotated[date, BeforeValidator(_day)]
