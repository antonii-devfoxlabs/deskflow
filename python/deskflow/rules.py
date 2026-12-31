"""The desk's rules: which team, how fast, and where a ticket is."""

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


def hours(priority: str, plan: str) -> int:
    """How many hours the desk has to answer."""
    if priority == "urgent":
        answer_in = 2
    elif priority == "high":
        answer_in = 8
    elif priority == "normal":
        answer_in = 24
    else:
        answer_in = 72
    if plan == "business":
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
