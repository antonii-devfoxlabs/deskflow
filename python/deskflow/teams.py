"""Which team takes a new ticket. Every team answers for itself."""

import math
from collections.abc import Callable
from dataclasses import dataclass

from deskflow import categories
from deskflow.errors import DeskError
from deskflow.rules import Facts


@dataclass(frozen=True)
class Team:
    """A team, its room for open tickets, and what it is for."""

    name: str
    room: float
    about: Callable[[Facts], bool]

    def can_take(self, facts: Facts, taken: list[str]) -> bool:
        """`taken` has the name of a team for every open ticket."""
        return self.about(facts) and taken.count(self.name) < self.room


def knows(team: str) -> Callable[[Facts], bool]:
    """A team is for the categories that it has in `categories`."""
    inside = categories.TEAMS[team]
    return lambda facts: any(part.has(facts.category) for part in inside)


CHAIN: list[Team] = [
    Team("On call", 2, lambda facts: facts.priority == "urgent"),
    Team("Billing", 3, knows("Billing")),
    Team("Technical", 4, knows("Technical")),
    Team("Helpers", 3, lambda facts: facts.category in ("login", "password")),
    # The last team takes everything, and it is never full.
    Team("General", math.inf, lambda facts: True),
]


def route(facts: Facts, taken: list[str]) -> str:
    """Ask one team after the other. The first that says yes takes it."""
    for team in CHAIN:
        if team.can_take(facts, taken):
            return team.name
    raise DeskError("no team can take this ticket")
