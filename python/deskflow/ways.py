"""The ways to give the agents the tickets that nobody has."""

from collections.abc import Iterable, Mapping
from typing import Any, Protocol

# Each agent who is at work, and how many tickets they have now.
type Loads = Mapping[str, int]


def count(
    active: list[dict[str, Any]], agents: Iterable[str]
) -> dict[str, int]:
    """How many of these tickets each agent has."""
    owners = [ticket["assignee"] for ticket in active]
    return {agent: owners.count(agent) for agent in agents}


class Way(Protocol):
    """One way to choose the agent for a ticket."""

    def pick(self, loads: Loads, given: int) -> str:
        """The agent for the next ticket; `given` are out already."""

    def after(self, loads: Loads, given: int) -> Way:
        """The way for the ticket after that one."""


class Turns:
    """One agent after the other, in the order of the list."""

    def pick(self, loads: Loads, given: int) -> str:
        return list(loads)[given % len(loads)]

    def after(self, loads: Loads, given: int) -> Way:
        # Everybody has a new ticket, and there are more: a busy day.
        return Fewest() if given == len(loads) else self


class Fewest:
    """The agent who has the fewest tickets now."""

    def pick(self, loads: Loads, given: int) -> str:
        return min(loads, key=lambda agent: loads[agent])

    def after(self, loads: Loads, given: int) -> Way:
        return self
