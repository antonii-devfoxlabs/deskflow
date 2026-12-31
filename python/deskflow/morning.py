"""Every morning: one email to each agent, with their open tickets."""

from collections.abc import Callable
from contextlib import closing
from sqlite3 import Row

from deskflow import storage
from deskflow.emails import Message

ADDRESSES = {"Grace": "grace@example.com", "Omar": "omar@example.com"}
LAST_LINE = "Deskflow Ltd, 5 Mill Road, Leeds"


def remind(send: Callable[[Message], None]) -> None:
    """Send each agent the list of their open tickets."""
    for agent, address in ADDRESSES.items():
        with closing(storage.connect()) as database:
            tickets = database.execute(
                "SELECT * FROM tickets WHERE assignee = ? AND closed = 0"
                " ORDER BY due",
                (agent,),
            ).fetchall()
        if tickets:
            body = "\n".join(_line(ticket) for ticket in tickets)
            body = f"{body}\n\n{LAST_LINE}"
            send(Message(address, "Your open tickets", body))


def _line(ticket: Row) -> str:
    status = "in progress"
    if ticket["waiting"]:
        status = "waiting for the customer"
    return f"Ticket {ticket['id']}: {ticket['subject']}, {status}"
