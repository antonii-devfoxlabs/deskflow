"""The support desk: a ticket, from the first email to the last."""

import time
from collections.abc import Callable
from contextlib import closing
from typing import Any

from deskflow import emails, rules, storage

AGENTS = {
    "Grace": "grace@example.com",
    "Omar": "omar@example.com",
    "Mia": "mia@example.com",
}

# Send hands one email over for delivery. If it comes back without an
# error, the email is on its way.
Send = Callable[[emails.Message], None]


class DeskError(Exception):
    """The desk cannot do what it was asked."""


def submit(
    email: str, subject: str, category: str, priority: str, send: Send
) -> int:
    """Open a ticket for a customer, and return its number."""
    with closing(storage.connect()) as database:
        customer = database.execute(
            "SELECT * FROM customers WHERE email = ?", (email,)
        ).fetchone()
        if customer is None:
            raise DeskError(f"no customer has the address {email}")
        team = rules.route(category, priority)
        opened = int(time.time())
        facts = rules.Facts(category, priority, customer["plan"])
        due = opened + rules.hours(facts) * 3_600
        number = database.execute(
            "INSERT INTO tickets (customer, subject, category, priority,"
            " team, opened, due) VALUES (?, ?, ?, ?, ?, ?, ?)",
            (customer["id"], subject, category, priority, team, opened, due),
        ).lastrowid
    assert number is not None
    send(emails.opened(find(number)))
    return number


def find(number: int) -> dict[str, Any]:
    """A ticket, with the customer who sent it."""
    with closing(storage.connect()) as database:
        ticket = database.execute(
            "SELECT * FROM tickets WHERE id = ?", (number,)
        ).fetchone()
        if ticket is None:
            raise DeskError(f"there is no ticket {number}")
        customer = database.execute(
            "SELECT * FROM customers WHERE id = ?", (ticket["customer"],)
        ).fetchone()
    return {**ticket, "customer": dict(customer)}


def assign(number: int, agent: str, send: Send) -> None:
    """Give a ticket to an agent, who starts work on it."""
    if agent not in AGENTS:
        raise DeskError(f"no agent is called {agent}")
    ticket = find(number)
    with closing(storage.connect()) as database:
        database.execute(
            "UPDATE tickets SET assignee = ?, started = 1 WHERE id = ?",
            (agent, number),
        )
    send(emails.assigned(ticket, to=AGENTS[agent]))


def reply(number: int, text: str, send: Send) -> None:
    """Send the agent's answer; the desk now waits for the customer."""
    ticket = find(number)
    if ticket["assignee"] is None:
        raise DeskError(f"nobody has ticket {number} yet")
    with closing(storage.connect()) as database:
        database.execute(
            "UPDATE tickets SET waiting = 1 WHERE id = ?", (number,)
        )
    send(emails.answered(ticket, text))


def close(number: int, send: Send) -> None:
    """Close a ticket, and tell everyone who worked on it."""
    ticket = find(number)
    with closing(storage.connect()) as database:
        database.execute(
            "UPDATE tickets SET closed = 1 WHERE id = ?", (number,)
        )
    recipients = [ticket["customer"]["email"]]
    if ticket["assignee"] is not None:
        recipients.append(AGENTS[ticket["assignee"]])
    for recipient in recipients:
        send(emails.closed(ticket, to=recipient))
