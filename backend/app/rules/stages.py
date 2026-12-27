"""Stages, usual probabilities, open and late (D3, D6, D7)."""

from datetime import date

NEW, QUALIFIED, PROPOSAL, NEGOTIATION, WON, LOST = "New", "Qualified", "Proposal", "Negotiation", "Won", "Lost"
OPEN = (NEW, QUALIFIED, PROPOSAL, NEGOTIATION)
CLOSED = (WON, LOST)
STAGES = OPEN + CLOSED

USUAL_PROBABILITY = {NEW: 10, QUALIFIED: 25, PROPOSAL: 50, NEGOTIATION: 75, WON: 100, LOST: 0}


def is_open(stage: str) -> bool:
    return stage in OPEN


def probability(stage: str, by_hand: int | None) -> int:
    """D6: the stage's usual one, unless it was set by hand. Won and Lost are fixed."""
    return by_hand if by_hand is not None and is_open(stage) else USUAL_PROBABILITY[stage]


def days_late(stage: str, close_date: date | None, today: date) -> int:
    """D7: how many days an open deal is past its close date. 0 means it isn't late."""
    if not is_open(stage) or close_date is None:
        return 0
    return max(0, (today - close_date).days)
