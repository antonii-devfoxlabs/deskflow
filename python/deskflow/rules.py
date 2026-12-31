"""The desk's rules: which team, how fast, and where a ticket is."""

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


def hours(facts: Facts) -> int:
    """How many hours the desk has to answer."""
    if facts.priority == "urgent":
        answer_in = 2
    elif facts.priority == "high":
        answer_in = 8
    elif facts.priority == "normal":
        answer_in = 24
    else:
        answer_in = 72
    if facts.plan == "business":
        answer_in //= 2
    return answer_in


def status(ticket: dict[str, Any]) -> str:
    if ticket["closed"]:
        return "closed"
    if ticket["waiting"]:
        return "waiting for the customer"
    if ticket["started"]:
        return "in progress"
    return "open"
