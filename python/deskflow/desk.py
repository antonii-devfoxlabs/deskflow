"""The support desk: a ticket, from the first email to the last."""

import sqlite3
from collections.abc import Callable
from dataclasses import dataclass
from typing import Any, Protocol

from deskflow import emails, rules, storage

AGENTS = {
    "Grace": "grace@example.com",
    "Omar": "omar@example.com",
    "Mia": "mia@example.com",
}

# Send hands one email over for delivery. If it comes back without an
# error, the email is on its way. If the email is refused, it raises
# NotSent.
Send = Callable[[emails.Message], None]

# Clock answers with the time at this moment, in seconds since 1970.
Clock = Callable[[], int]


class TicketRepository(Protocol):
    """All the tickets of the desk, as if they were in a list.

    The code that uses it does not know where the tickets are kept.
    """

    def get(self, number: int) -> dict[str, Any] | None:
        """One ticket with the customer who sent it, or None."""

    def active(self) -> list[dict[str, Any]]:
        """The tickets the desk still works on, the most urgent first.

        In this list, a ticket has only the number of its customer.
        """

    def add(self, drafts: list[dict[str, Any]]) -> list[int]:
        """Add every new ticket or none, and return their numbers."""

    def save(self, ticket: dict[str, Any]) -> None:
        """Keep a ticket that came from get, as it is now."""

    def remove(self, number: int) -> None:
        """Hide a ticket from get and active; it is not deleted."""


class CustomerRepository(Protocol):
    """All the customers of the desk."""

    def get(self, email: str) -> dict[str, Any] | None:
        """The customer with this address, or None."""


class DeskError(Exception):
    """The desk cannot do what it was asked."""


class NotSent(Exception):
    """An email was refused, so it is not on its way."""


@dataclass(frozen=True)
class Call:
    """What a customer asks for, before it is a ticket."""

    email: str
    subject: str
    category: str
    priority: str


class Desk:
    """The steps of a ticket, with the parts that they share."""

    def __init__(
        self, database: sqlite3.Connection, send: Send, clock: Clock
    ) -> None:
        self._database = database
        self._send = send
        self._clock = clock

    def submit(
        self, email: str, subject: str, category: str, priority: str
    ) -> int:
        """Open a ticket for a customer, and return its number."""
        call = Call(email, subject, category, priority)
        number = add(self._database, call, now=self._clock())
        self._send(emails.opened(find(self._database, number)))
        return number

    def enter(self, calls: list[Call]) -> list[int]:
        """Open a ticket for every call on a list, or for none of them."""
        now = self._clock()
        self._database.execute("BEGIN")
        try:
            numbers = [add(self._database, call, now) for call in calls]
            self._database.execute("COMMIT")
        except Exception:
            # The connection stays open, so the group has to be dropped.
            self._database.execute("ROLLBACK")
            raise
        for number in numbers:
            self._send(emails.opened(find(self._database, number)))
        return numbers

    def assign(self, number: int, agent: str) -> None:
        """Give a ticket to an agent, who starts work on it."""
        if agent not in AGENTS:
            raise DeskError(f"no agent is called {agent}")
        ticket = find(self._database, number)
        self._database.execute(
            "UPDATE tickets SET assignee = ?, started = 1 WHERE id = ?",
            (agent, number),
        )
        self._send(emails.assigned(ticket, to=AGENTS[agent]))

    def reply(self, number: int, text: str) -> None:
        """Send the agent's answer; the desk now waits for the customer."""
        ticket = find(self._database, number)
        if ticket["assignee"] is None:
            raise DeskError(f"nobody has ticket {number} yet")
        self._database.execute(
            "UPDATE tickets SET waiting = 1 WHERE id = ?", (number,)
        )
        self._send(emails.answered(ticket, text))

    def close(self, number: int) -> None:
        """Close a ticket, and tell everyone who worked on it."""
        ticket = find(self._database, number)
        self._database.execute(
            "UPDATE tickets SET closed = 1 WHERE id = ?", (number,)
        )
        recipients = [ticket["customer"]["email"]]
        if ticket["assignee"] is not None:
            recipients.append(AGENTS[ticket["assignee"]])
        for recipient in recipients:
            self._send(emails.closed(ticket, to=recipient))

    def remove(self, number: int) -> None:
        """Remove a ticket that was opened by mistake; nobody is told."""
        find(self._database, number)
        storage.remove(self._database, number)


def draft(
    customers: CustomerRepository, call: Call, now: int
) -> dict[str, Any]:
    """A new ticket, opened now; only its number is still missing."""
    customer = customers.get(call.email)
    if customer is None:
        raise DeskError(f"no customer has the address {call.email}")
    facts = rules.Facts(call.category, call.priority, customer["plan"])
    return {
        "customer": customer,
        "subject": call.subject,
        "category": call.category,
        "priority": call.priority,
        "team": rules.route(call.category, call.priority),
        "assignee": None,
        "started": 0,
        "waiting": 0,
        "closed": 0,
        "opened": now,
        "due": now + rules.hours(facts) * 3_600,
    }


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
    ticket = storage.get(database, number)
    if ticket is None:
        raise DeskError(f"there is no ticket {number}")
    return ticket
