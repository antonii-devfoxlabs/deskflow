"""What the support team reads: a page, the report and the poster."""

import time
from contextlib import closing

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
    """The support manager's list: open and late tickets, by team."""
    now = int(time.time())
    with closing(storage.connect()) as database:
        teams = database.execute(
            "SELECT team, COUNT(*) AS open,"
            " SUM(waiting = 0 AND due < ?) AS late"
            " FROM tickets WHERE closed = 0 GROUP BY team ORDER BY team",
            (now,),
        ).fetchall()
    lines = ["Open tickets"]
    for row in teams:
        lines.append(f"  {row['team']}: {row['open']}, late {row['late']}")
    return "\n".join(lines)


def poster() -> str:
    """For the wall: the tickets that wait a fixed time at most."""
    lines = ["Answer these first"]
    for row in rules.FIXED:
        lines.append(f"  {row.text}: {row.most} h")
    return "\n".join(lines)
