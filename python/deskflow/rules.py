"""The desk's rules: which team, how fast, and where a ticket is."""

import re
from collections.abc import Callable
from dataclasses import dataclass
from typing import Any

from deskflow import categories

# The desk keeps every time in seconds. This is one hour.
HOUR = 3_600


def route(category: str, priority: str) -> str:
    """The team that takes a new ticket."""
    if priority == "urgent":
        return "On call"
    for team, inside in categories.TEAMS.items():
        if any(part.has(category) for part in inside):
            return team
    return "General"


@dataclass(frozen=True)
class Facts:
    """What a rule about the answer time may look at."""

    category: str
    priority: str
    plan: str


# A limit answers the most hours a ticket may wait, or None when it has
# nothing to say about this ticket. You can ask it about any ticket: it
# never raises an error, never answers 0 or less, and changes nothing.
Limit = Callable[[Facts], int | None]

HOURS = {"urgent": 2, "high": 8, "normal": 24}

PRIORITIES = ["urgent", "high", "normal", "low", "vip"]


def usual(facts: Facts) -> int:
    """Every ticket has a limit, by its priority: 72 hours if not listed."""
    return HOURS.get(facts.priority, 72)


def business(facts: Facts) -> int | None:
    """On the business plan, a customer waits half as long."""
    return usual(facts) // 2 if facts.plan == "business" else None


def crash(facts: Facts) -> int | None:
    """When the app crashes, a customer waits half as long."""
    a_crash = categories.CRASH.has(facts.category)
    return usual(facts) // 2 if a_crash else None


@dataclass(frozen=True)
class Fixed:
    """A limit with one number, the same for every ticket it is about."""

    text: str
    most: int
    about: Callable[[Facts], bool]

    def limit(self, facts: Facts) -> int | None:
        return self.most if self.about(facts) else None


FIXED: list[Fixed] = [
    Fixed("A vip ticket", 1, lambda facts: facts.priority == "vip"),
    Fixed(
        "A customer who cannot log in",
        4,
        lambda facts: facts.category in ("login", "password"),
    ),
]

LIMITS: list[Limit] = [
    usual,
    business,
    crash,
    *[row.limit for row in FIXED],
]


def hours(facts: Facts) -> int:
    """How many hours the desk has to answer: the shortest limit."""
    answers = [limit(facts) for limit in LIMITS]
    return min(answer for answer in answers if answer is not None)


def is_address(text: str) -> bool:
    """One @ with something on both sides, and no space."""
    return re.fullmatch(r"[^@\s]+@[^@\s]+", text) is not None


def status(ticket: dict[str, Any]) -> str:
    if ticket["closed"]:
        return "closed"
    if ticket["waiting"]:
        return "waiting for the customer"
    if ticket["started"]:
        return "in progress"
    return "open"


def may_see(ticket: dict[str, Any], agent: str) -> bool:
    """Only the agent who has the ticket may see its customer."""
    return ticket["assignee"] == agent


def late(ticket: dict[str, Any], now: int) -> bool:
    """The desk still has to answer, and the deadline has passed."""
    return _needs_an_answer(ticket) and ticket["due"] < now


def soon(ticket: dict[str, Any], now: int) -> bool:
    """The desk still has to answer, within the next hour."""
    return _needs_an_answer(ticket) and now <= ticket["due"] <= now + HOUR


def _needs_an_answer(ticket: dict[str, Any]) -> bool:
    return not ticket["waiting"] and not ticket["closed"]
