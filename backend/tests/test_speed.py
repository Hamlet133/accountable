"""Q2: every answer with 500 organizations, 1,000 contacts, 500 deals and 5,000 activities.

A screen has a second to open. The backend may use a third of it, which leaves the rest for drawing.
`e2e/speed.spec.ts` times the whole screen.
"""

from time import perf_counter

import pytest
from conftest import TODAY, day
from large import fill_large

LIMIT = 0.33


@pytest.fixture
def large(api):
    fill_large(api.database, TODAY)
    return api


def test_every_answer_is_quick(large):
    changes = [
        ("POST", "deals/1/move", {"stage": "Won", "above": None}),
        ("PUT", "contacts/1", {"name": "Renamed"}),
        ("POST", "activities", {"deal_id": 1, "follow_up": "Call", "due_on": day(1)}),
        ("POST", "activities/1/done", None),
        ("GET", "organizations/2/deletion", None),
        ("DELETE", "deals/2", None),
        ("DELETE", "contacts/3", None),
    ]
    screens = ["dashboard", "organizations", "contacts", "deals", "deals/won-by-month", "pipeline", "organizations/1", "contacts/1", "deals/1", "sample"]
    slow = {}
    for request in [("GET", screen, None) for screen in screens] + changes:
        best = float("inf")
        for _ in range(3 if request[0] == "GET" else 1):
            started = perf_counter()
            answer = large.call(*request)
            best = min(best, perf_counter() - started)
            assert answer.status_code < 300, answer.text
        print(f"{request[0]:6} {request[1]:28} {best * 1000:6.0f} ms")
        if best > LIMIT:
            slow[request[:2]] = round(best, 2)
    assert not slow, f"Slower than {LIMIT} s: {slow}"
