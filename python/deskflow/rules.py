"""The desk's rules: which team, how fast, and where a ticket is."""

from collections.abc import Callable
from dataclasses import dataclass
from typing import Any

# Each team's categories, and the sub-categories under each of them.
TEAMS = {
    "Billing": {
        "payments": ["refund", "receipt"],
        "plans": ["upgrade", "cancel"],
    },
    "Technical": {
        "account": ["login", "password"],
        "app": ["crash", "slow"],
    },
}


def route(category: str, priority: str) -> str:
    """The team that takes a new ticket."""
    if priority == "urgent":
        return "On call"
    for team, categories in TEAMS.items():
        for name, subcategories in categories.items():
            if category == name:
                return team
            for subcategory in subcategories:
                if category == subcategory:
                    return team
    return "General"


@dataclass(frozen=True)
class Facts:
    """What a rule about the answer time may look at."""

    category: str
    priority: str
    plan: str


# A limit answers the most hours a ticket may wait, or None when it has
# nothing to say about this ticket. It must answer for every ticket: it
# never raises an error, never answers 0 or less, and changes nothing.
Limit = Callable[[Facts], int | None]

HOURS = {"urgent": 2, "high": 8, "normal": 24}


def usual(facts: Facts) -> int:
    """Every ticket has a limit, by its priority: 72 hours if not listed."""
    return HOURS.get(facts.priority, 72)


def business(facts: Facts) -> int | None:
    """On the business plan, a customer waits half as long."""
    return usual(facts) // 2 if facts.plan == "business" else None


def vip(facts: Facts) -> int | None:
    """A vip ticket waits one hour, on every plan."""
    return 1 if facts.priority == "vip" else None


def locked(facts: Facts) -> int | None:
    """A customer who cannot log in waits four hours at most."""
    return 4 if facts.category in ("login", "password") else None


LIMITS: list[Limit] = [
    usual,
    business,
    vip,
    locked,
]


def hours(facts: Facts) -> int:
    """How many hours the desk has to answer: the shortest limit."""
    answers = [limit(facts) for limit in LIMITS]
    return min(answer for answer in answers if answer is not None)


def status(ticket: dict[str, Any]) -> str:
    if ticket["closed"]:
        return "closed"
    if ticket["waiting"]:
        return "waiting for the customer"
    if ticket["started"]:
        return "in progress"
    return "open"
