"""What needs doing next: groups, order, reasons, the first item, and the 24 for the sunburst (N1 to N8, F2, F8)."""

from dataclasses import dataclass
from datetime import date

from app.rules import stages
from app.rules.words import count, in_words, short_date

OVERDUE, TODAY, NO_NEXT_STEP, COMING_UP, LATER = "Overdue", "Today", "No next step", "Coming up", "Later"
GROUPS = (OVERDUE, TODAY, NO_NEXT_STEP, COMING_UP, LATER)
URGENT = (OVERDUE, TODAY)

DAYS_COMING_UP = 7
BESIDE = 3
IN_SUNBURST = 24


@dataclass(frozen=True)
class Deal:
    id: int
    name: str
    stage: str
    value: int | None
    close_date: date | None
    organization: str
    contact: str | None = None


@dataclass(frozen=True)
class FollowUp:
    """One still to do. It's on a deal, or on a contact alone."""

    activity_id: int
    what: str
    due_on: date
    deal: Deal | None = None
    contact_id: int | None = None
    contact: str | None = None
    organization: str | None = None


@dataclass(frozen=True)
class Item:
    group: str
    title: str
    activity_id: int | None
    deal_id: int | None
    contact_id: int | None
    contact: str | None
    organization: str | None
    deal: str | None
    value: int | None
    due_on: date | None
    days: int | None
    """Days until it's due. Below zero is overdue, and none means there's no next step."""
    reason: str
    late: str | None
    number: int | None = None


@dataclass(frozen=True)
class NextSteps:
    items: list[Item]
    first: Item | None
    beside: list[Item]
    groups: list[tuple[str, list[Item]]]
    later: list[Item]
    sunburst: list[Item]
    largest: int
    """The value the sunburst's dots are compared with: the largest open deal."""
    summary: str
    upcoming: Item | None
    """N8: with nothing to do, the next follow-up that's coming up."""


def without_next_step(deals: list[Deal], follow_ups: list[FollowUp]) -> list[Deal]:
    """N1: open deals with no follow-up still to do on the deal itself."""
    planned = {step.deal.id for step in follow_ups if step.deal}
    return [deal for deal in deals if stages.is_open(deal.stage) and deal.id not in planned]


def group_of(days: int) -> str:
    if days < 0:
        return OVERDUE
    if days == 0:
        return TODAY
    return COMING_UP if days <= DAYS_COMING_UP else LATER


def due_words(due_on: date, today: date) -> str:
    days = (due_on - today).days
    if days < 0:
        return f"Overdue by {count(-days, 'day')}"
    if days == 0:
        return "Due today"
    if days == 1:
        return "Due tomorrow"
    return f"Due {short_date(due_on, today)}"


def _late_words(deal: Deal | None, today: date) -> str | None:
    late = stages.days_late(deal.stage, deal.close_date, today) if deal else 0
    return f"Deal is {count(late, 'day')} past its close date" if late else None


def _from_follow_up(step: FollowUp, today: date) -> Item:
    days = (step.due_on - today).days
    deal = step.deal
    return Item(
        group=group_of(days),
        title=step.what,
        activity_id=step.activity_id,
        deal_id=deal.id if deal else None,
        contact_id=None if deal else step.contact_id,
        contact=deal.contact if deal else step.contact,
        organization=deal.organization if deal else step.organization,
        deal=deal.name if deal else None,
        value=deal.value if deal else None,
        due_on=step.due_on,
        days=days,
        reason=due_words(step.due_on, today),
        late=_late_words(deal, today),
    )


def _from_deal(deal: Deal, today: date) -> Item:
    return Item(
        group=NO_NEXT_STEP,
        title=deal.name,
        activity_id=None,
        deal_id=deal.id,
        contact_id=None,
        contact=deal.contact,
        organization=deal.organization,
        deal=deal.name,
        value=deal.value,
        due_on=None,
        days=None,
        reason="No next step",
        late=_late_words(deal, today),
    )


def _order(item: Item):
    """N2: by group, then by date, then the larger deal. Follow-ups on a contact alone come last on their date."""
    value = -1 if item.deal_id is None else item.value or 0
    return (GROUPS.index(item.group), item.days or 0, -value, item.deal_id or 0, item.activity_id or 0)


def summary(overdue: int, today: int, no_next_step: int) -> str:
    def things(number: int) -> str:
        return f"{in_words(number).capitalize()} {'thing is' if number == 1 else 'things are'}"

    if overdue and today:
        return f"{things(overdue)} overdue, and {in_words(today)} {'is' if today == 1 else 'are'} due today."
    if overdue:
        return f"{things(overdue)} overdue, and nothing is due today."
    if today:
        return f"{things(today)} due today, and nothing is overdue."
    if no_next_step:
        deals = "deal has" if no_next_step == 1 else "deals have"
        return f"Nothing is due today, and {in_words(no_next_step)} {deals} no next step."
    return "Nothing is overdue or due today."


def next_steps(deals: list[Deal], follow_ups: list[FollowUp], today: date) -> NextSteps:
    items = [_from_follow_up(step, today) for step in follow_ups]
    items += [_from_deal(deal, today) for deal in without_next_step(deals, follow_ups)]
    items.sort(key=_order)

    # N8: later follow-ups alone don't count as something to do.
    listed = [item for item in items if item.group != LATER]
    later = [item for item in items if item.group == LATER]

    # F8: the first item, then up to three more that are overdue or due today, numbered in the order to do them.
    shown = listed[:1] + [item for item in listed[1:] if item.group in URGENT][:BESIDE]
    numbered = [Item(**{**item.__dict__, "number": place}) for place, item in enumerate(shown, start=1)]
    first, beside = (numbered[0] if numbered else None), numbered[1:]

    rest = [item for item in listed if item not in shown]
    groups = [(name, [item for item in rest if item.group == name]) for name in GROUPS]

    # F2: the first 24 in the list's order, drawn soonest first and then the deals without a date.
    drawn = (numbered + [item for item in items if item not in shown])
    drawn = sorted(drawn, key=_order)[:IN_SUNBURST]
    drawn = [item for item in drawn if item.due_on] + [item for item in drawn if not item.due_on]

    sizes = [deal.value or 0 for deal in deals if stages.is_open(deal.stage)]
    in_group = [item.group for item in items]
    return NextSteps(
        items=items,
        first=first,
        beside=beside,
        groups=[(name, inside) for name, inside in groups if inside],
        later=later,
        sunburst=drawn,
        largest=max(sizes, default=0),
        summary=summary(in_group.count(OVERDUE), in_group.count(TODAY), in_group.count(NO_NEXT_STEP)),
        upcoming=later[0] if later and not listed else None,
    )
