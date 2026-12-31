"""The support desk: a ticket, from the first email to the last."""

import sqlite3
import time
from collections.abc import Callable
from contextlib import closing
from dataclasses import dataclass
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


@dataclass(frozen=True)
class Call:
    """What a customer asks for, before it is a ticket."""

    email: str
    subject: str
    category: str
    priority: str


def submit(
    email: str, subject: str, category: str, priority: str, send: Send
) -> int:
    """Open a ticket for a customer, and return its number."""
    call = Call(email, subject, category, priority)
    with closing(storage.connect()) as database:
        number = add(database, call, now=int(time.time()))
        send(emails.opened(find(database, number)))
    return number


def enter(calls: list[Call], send: Send) -> list[int]:
    """Open a ticket for every call on a list, or for none of them."""
    now = int(time.time())
    with closing(storage.connect()) as database:
        # If a call is refused, the connection closes before COMMIT. Then
        # SQLite keeps none of the tickets.
        database.execute("BEGIN")
        numbers = [add(database, call, now) for call in calls]
        database.execute("COMMIT")
        for number in numbers:
            send(emails.opened(find(database, number)))
    return numbers


def add(database: sqlite3.Connection, call: Call, now: int) -> int:
    """Save one new ticket, opened now, on the connection of the caller."""
    customer = database.execute(
        "SELECT * FROM customers WHERE email = ?", (call.email,)
    ).fetchone()
    if customer is None:
        raise DeskError(f"no customer has the address {call.email}")
    team = rules.route(call.category, call.priority)
    facts = rules.Facts(call.category, call.priority, customer["plan"])
    due = now + rules.hours(facts) * 3_600
    number = database.execute(
        "INSERT INTO tickets (customer, subject, category, priority,"
        " team, opened, due) VALUES (?, ?, ?, ?, ?, ?, ?)",
        (
            customer["id"],
            call.subject,
            call.category,
            call.priority,
            team,
            now,
            due,
        ),
    ).lastrowid
    assert number is not None
    return number


def find(database: sqlite3.Connection, number: int) -> dict[str, Any]:
    """A ticket, with the customer who sent it."""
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
    with closing(storage.connect()) as database:
        ticket = find(database, number)
        database.execute(
            "UPDATE tickets SET assignee = ?, started = 1 WHERE id = ?",
            (agent, number),
        )
    send(emails.assigned(ticket, to=AGENTS[agent]))


def reply(number: int, text: str, send: Send) -> None:
    """Send the agent's answer; the desk now waits for the customer."""
    with closing(storage.connect()) as database:
        ticket = find(database, number)
        if ticket["assignee"] is None:
            raise DeskError(f"nobody has ticket {number} yet")
        database.execute(
            "UPDATE tickets SET waiting = 1 WHERE id = ?", (number,)
        )
    send(emails.answered(ticket, text))


def close(number: int, send: Send) -> None:
    """Close a ticket, and tell everyone who worked on it."""
    with closing(storage.connect()) as database:
        ticket = find(database, number)
        database.execute(
            "UPDATE tickets SET closed = 1 WHERE id = ?", (number,)
        )
    recipients = [ticket["customer"]["email"]]
    if ticket["assignee"] is not None:
        recipients.append(AGENTS[ticket["assignee"]])
    for recipient in recipients:
        send(emails.closed(ticket, to=recipient))
