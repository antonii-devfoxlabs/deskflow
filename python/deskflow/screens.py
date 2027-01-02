"""What the support team reads: pages, the report and three lists."""

from collections import Counter
from collections.abc import Iterable
from typing import Any

from deskflow import categories, desk, rules
from deskflow.state import MOVES, State, allowed


def page(ticket: dict[str, Any], steps: Iterable[str] = ()) -> str:
    """What an agent sees when they open a ticket, and what to do."""
    assignee = ticket["assignee"]
    lines = [
        f"Ticket {ticket['id']}: {ticket['subject']}",
        f"  team      {ticket['team']}",
        f"  agent     {'nobody yet' if assignee is None else assignee}",
        f"  answer    within {ticket['deadline'].hours()} h",
        f"  status    {rules.status(ticket)}",
    ]
    if ticket["state"] == State.ON_HOLD:
        lines.append(f"  waits for {ticket['company']}")
    if ticket["reopened"]:
        lines.append("  reopened  yes")
    lines.append(f"  you can   {', '.join(allowed(ticket))}")
    for place, step in enumerate(steps, start=1):
        lines.append(f"  step {place}    {step}")
    return "\n".join(lines)


def moves() -> str:
    """Every move from one state to another, as a picture for Mermaid."""
    ids = {state: state.replace(" ", "_") for state in MOVES}
    lines = ["stateDiagram-v2"]
    lines += [f'  state "{state}" as {ids[state]}' for state in MOVES]
    lines.append(f"  [*] --> {State.OPEN}")
    for state, row in MOVES.items():
        for step, after in row.items():
            if after != state:
                lines.append(f"  {ids[state]} --> {ids[after]}: {step}")
    return "\n".join(lines)


def contact(ticket: dict[str, Any]) -> str:
    """Who sent the ticket, for an agent who asks."""
    customer = ticket["customer"]
    return f"  customer  {customer['name']}, {customer['email'].text}"


def greeting(ticket: dict[str, Any]) -> str:
    """The first words of an answer, for an agent who writes one."""
    return f"  greeting  Hello {ticket['customer']['name']},"


def report(tickets: desk.TicketRepository, now: int) -> str:
    """The support manager's list: open tickets by team, late and due soon."""
    return summary(tickets.active(), now)


def summary(tickets: list[dict[str, Any]], now: int) -> str:
    """The report's words, for these tickets at this moment."""
    lines = ["Open tickets"]
    for team in sorted({ticket["team"] for ticket in tickets}):
        mine = [ticket for ticket in tickets if ticket["team"] == team]
        late = sum(rules.late(ticket, now) for ticket in mine)
        soon = sum(rules.soon(ticket, now) for ticket in mine)
        lines.append(f"  {team}: {len(mine)}, late {late}, soon {soon}")
    return "\n".join(lines)


def poster() -> str:
    """For the wall: the tickets that wait a fixed time at most."""
    lines = ["Answer these first"]
    for row in rules.FIXED:
        lines.append(f"  {row.text}: {row.most} h")
    return "\n".join(lines)


def choices() -> str:
    """For an agent: every category a ticket can have, under its team."""
    lines = ["Categories"]
    for team, inside in categories.TEAMS.items():
        number = sum(len(list(category)) for category in inside)
        lines.append(f"  {team}: {number}")
        for category in inside:
            lines.extend(f"    {line}" for line in category.lines())
    return "\n".join(lines)


def overview(tickets: list[dict[str, Any]]) -> str:
    """For the manager: how many of these tickets each category has."""
    numbers = Counter(ticket["category"] for ticket in tickets)
    lines = ["Open tickets by category"]
    for team, inside in categories.TEAMS.items():
        lines.append(f"  {team}")
        names = [name for category in inside for name in category]
        width = max(len(name) for name in names)
        for name in names:
            lines.append(f"    {name.ljust(width)}  {numbers[name]}")
    quiet = [name for name in categories.CRASH if numbers[name] == 0]
    crashes = ", ".join(quiet) or "none"
    lines.append(f"  Crashes without a ticket: {crashes}")
    return "\n".join(lines)
