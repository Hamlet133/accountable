"""The tables. Dates are dates, money is whole dollars and probability is whole percent.

Nothing here relies on a feature only SQLite has (K5). SQLite doesn't enforce the links between tables, so the
store removes or empties linked records itself.
"""

from sqlalchemy import JSON, BigInteger, Boolean, Column, Date, DateTime, ForeignKey, Index, Integer, MetaData, String, Table, Text

metadata = MetaData()


def _every_record():
    return [Column("created_on", Date, nullable=False), Column("is_sample", Boolean, nullable=False, default=False)]


organizations = Table(
    "organizations",
    metadata,
    Column("id", Integer, primary_key=True),
    Column("name", String(200), nullable=False),
    Column("website", String(300)),
    Column("industry", String(200)),
    Column("notes", Text),
    *_every_record(),
)

contacts = Table(
    "contacts",
    metadata,
    Column("id", Integer, primary_key=True),
    Column("name", String(200), nullable=False),
    Column("email", String(300)),
    Column("phone", String(100)),
    Column("job_title", String(200)),
    Column("organization_id", ForeignKey("organizations.id"), index=True),
    Column("status", String(20), nullable=False),
    # Set when a win makes them a customer, and emptied when the status is changed by hand (W4, G4).
    Column("status_before_win", String(20)),
    *_every_record(),
)

deals = Table(
    "deals",
    metadata,
    Column("id", Integer, primary_key=True),
    Column("name", String(200), nullable=False),
    Column("organization_id", ForeignKey("organizations.id"), nullable=False, index=True),
    Column("main_contact_id", ForeignKey("contacts.id"), index=True),
    Column("stage", String(20), nullable=False),
    Column("value", BigInteger),
    Column("probability", Integer, nullable=False),
    Column("close_date", Date),
    Column("position", Integer, nullable=False),
    *_every_record(),
    Index("deals_by_place", "stage", "position"),
)

activities = Table(
    "activities",
    metadata,
    Column("id", Integer, primary_key=True),
    Column("type", String(10), nullable=False),
    Column("contact_id", ForeignKey("contacts.id"), index=True),
    Column("deal_id", ForeignKey("deals.id"), index=True),
    Column("description", Text),
    Column("happened_on", Date, index=True),
    Column("follow_up", String(300)),
    Column("due_on", Date, index=True),
    Column("done_on", Date),
    Column("created_at", DateTime, nullable=False),
    *_every_record(),
)

stage_entries = Table(
    "stage_entries",
    metadata,
    Column("id", Integer, primary_key=True),
    Column("deal_id", ForeignKey("deals.id"), nullable=False, index=True),
    # The exact time, in UTC, which only sets the order. `on_date` is the salesperson's date.
    Column("at", DateTime, nullable=False),
    Column("on_date", Date, nullable=False, index=True),
    Column("from_stage", String(20)),
    Column("to_stage", String(20), nullable=False),
    Column("changes", JSON, nullable=False),
)

settings = Table("settings", metadata, Column("key", String(50), primary_key=True), Column("value", String(200), nullable=False))
