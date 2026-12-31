"""What the support team reads: a page, the report and the poster."""

import time
from contextlib import closing
from typing import Any

from deskflow import desk, rules, storage


def page(number: int) -> str:
    """What an agent sees when they open a ticket."""
    ticket = desk.find(number)
    assignee = ticket["assignee"]
    answer_in = (ticket["due"] - ticket["opened"]) // 3_600
    return "\n".join(
        [
            f"Ticket {number}: {ticket['subject']}",
            f"  customer  {ticket['customer']['name']}",
            f"  team      {ticket['team']}",
            f"  agent     {'nobody yet' if assignee is None else assignee}",
            f"  answer    within {answer_in} h",
            f"  status    {rules.status(ticket)}",
        ]
    )


def report() -> str:
    """The support manager's list: open tickets by team, late and due soon."""
    with closing(storage.connect()) as database:
        rows = database.execute(
            "SELECT * FROM tickets WHERE closed = 0"
        ).fetchall()
    return summary([dict(row) for row in rows], now=int(time.time()))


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
