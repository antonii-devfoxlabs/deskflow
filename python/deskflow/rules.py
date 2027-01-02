"""The desk's rules: which team, how fast, and where a ticket is."""

from collections.abc import Callable
from dataclasses import dataclass
from typing import Any

from deskflow import categories
from deskflow.deadline import HOUR
from deskflow.state import TO_ANSWER, words

# How many open tickets a team has room for.
ROOM = {"On call": 2, "Billing": 3, "Technical": 4}


def full(team: str, taken: list[str]) -> bool:
    """`taken` has the name of a team for every open ticket."""
    return taken.count(team) >= ROOM[team]


def route(category: str, priority: str, taken: list[str]) -> str:
    """The team that takes a new ticket. If it is full, General does."""
    if priority == "urgent":
        return "General" if full("On call", taken) else "On call"
    for team, inside in categories.TEAMS.items():
        if any(part.has(category) for part in inside):
            return "General" if full(team, taken) else team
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


def status(ticket: dict[str, Any]) -> str:
    """The state of a ticket, in the words of the page."""
    return words(ticket)


def may_see(ticket: dict[str, Any], agent: str) -> bool:
    """Only the agent who has the ticket may see its customer."""
    return ticket["assignee"] == agent


def late(ticket: dict[str, Any], now: int) -> bool:
    """The desk still has to answer, and the deadline has passed."""
    return ticket["state"] in TO_ANSWER and ticket["deadline"].due < now


def soon(ticket: dict[str, Any], now: int) -> bool:
    """The desk still has to answer, within the next hour."""
    due = ticket["deadline"].due
    return ticket["state"] in TO_ANSWER and now <= due <= now + HOUR
