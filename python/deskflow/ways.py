"""The ways to give the agents the tickets that nobody has."""

from collections.abc import Callable, Iterable, Mapping
from typing import Any

# Each agent who is at work, and how many tickets they have now.
type Loads = Mapping[str, int]


def count(
    active: list[dict[str, Any]], agents: Iterable[str]
) -> dict[str, int]:
    """How many of these tickets each agent has."""
    owners = [ticket["assignee"] for ticket in active]
    return {agent: owners.count(agent) for agent in agents}


# One way to choose the agent for the next ticket. `given` is how many
# tickets are out already. A way never says which way comes next.
type Way = Callable[[Loads, int], str]


def turns(loads: Loads, given: int) -> str:
    """One agent after the other, in the order of the list."""
    return list(loads)[given % len(loads)]


def fewest(loads: Loads, given: int) -> str:
    """The agent who has the fewest tickets now."""
    return min(loads, key=lambda agent: loads[agent])


# The words for the two ways. Whoever starts the morning picks one.
WAYS: Mapping[str, Way] = {"turns": turns, "fewest": fewest}
