"""Every morning: one email to each agent, with their open tickets."""

import sqlite3

from deskflow import desk, emails, rules


def remind(database: sqlite3.Connection, send: desk.Send) -> list[str]:
    """Send each agent their open tickets; return the refused addresses."""
    refused = []
    for agent, address in desk.AGENTS.items():
        numbers = _open_tickets(database, agent)
        tickets = [desk.find(database, number) for number in numbers]
        if tickets:
            listed = [(ticket, rules.status(ticket)) for ticket in tickets]
            try:
                send(emails.reminded(listed, to=address))
            except desk.NotSent:
                refused.append(address)
    return refused


def _open_tickets(database: sqlite3.Connection, agent: str) -> list[int]:
    """The numbers of an agent's open tickets, the most urgent first."""
    tickets = database.execute(
        "SELECT id FROM tickets WHERE assignee = ? AND closed = 0"
        " ORDER BY due",
        (agent,),
    ).fetchall()
    return [ticket["id"] for ticket in tickets]
