"""Every morning: one email to each agent, with their open tickets."""

import sqlite3

from deskflow import desk, emails, rules, storage


def remind(database: sqlite3.Connection, send: desk.Send) -> list[str]:
    """Send each agent their open tickets; return the refused addresses."""
    refused = []
    tickets = storage.active(database)
    for agent, address in desk.AGENTS.items():
        mine = [ticket for ticket in tickets if ticket["assignee"] == agent]
        if mine:
            listed = [(ticket, rules.status(ticket)) for ticket in mine]
            try:
                send(emails.reminded(listed, to=address))
            except desk.NotSent:
                refused.append(address)
    return refused
