"""The parts that a test hands in, in place of the real ones."""

from copy import deepcopy
from typing import Any

from deskflow.desk import (
    CustomerRepository,
    NotSent,
    Send,
    TicketRepository,
)
from deskflow.emails import Message


class FakeMail:
    """Keeps every email it gets. Nothing leaves the test."""

    def __init__(self) -> None:
        # Every email that was not refused, oldest first.
        self.sent: list[Message] = []
        self._refused: set[str] = set()

    def refuse(self, address: str) -> None:
        """From now on, refuse every email to this address."""
        self._refused.add(address)

    def send(self, message: Message) -> None:
        """Keep one email, or refuse it as the real send does."""
        if message.to in self._refused:
            raise NotSent(f"{message.to} was refused")
        self.sent.append(message)


class FakeClock:
    """Stands still until the test moves it."""

    def __init__(self) -> None:
        # In seconds since 1970, like the real time.
        self.now = 1_800_000_000

    def read(self) -> int:
        """Answer with the time, as the real clock does."""
        return self.now

    def forward(self, hours: int) -> None:
        """Move the time on."""
        self.now += hours * 3_600


class MemoryTickets:
    """Keeps the tickets in a dictionary, only while the test runs."""

    def __init__(self) -> None:
        self._kept: dict[int, dict[str, Any]] = {}
        self._removed: set[int] = set()

    def get(self, number: int) -> dict[str, Any] | None:
        if number in self._removed:
            return None
        return deepcopy(self._kept.get(number))

    def active(self) -> list[dict[str, Any]]:
        tickets = [
            {**ticket, "customer": ticket["customer"]["id"]}
            for number, ticket in self._kept.items()
            if not ticket["closed"] and number not in self._removed
        ]
        return sorted(tickets, key=lambda ticket: ticket["due"])

    def add(self, drafts: list[dict[str, Any]]) -> list[int]:
        return [self._insert(draft) for draft in drafts]

    def _insert(self, draft: dict[str, Any]) -> int:
        number = len(self._kept) + 1
        self.save({**draft, "id": number})
        return number

    def save(self, ticket: dict[str, Any]) -> None:
        self._kept[ticket["id"]] = deepcopy(ticket)

    def remove(self, number: int) -> None:
        self._removed.add(number)


class MemoryCustomers:
    """The same two customers that storage.reset writes."""

    def __init__(self) -> None:
        self._kept: dict[str, dict[str, Any]] = {
            "ada@example.com": {
                "id": 1,
                "name": "Ada",
                "email": "ada@example.com",
                "plan": "business",
            },
            "ben@example.com": {
                "id": 2,
                "name": "Ben",
                "email": "ben@example.com",
                "plan": "basic",
            },
        }

    def get(self, email: str) -> dict[str, Any] | None:
        return deepcopy(self._kept.get(email))


class MemoryFactory:
    """Keeps everything in memory: no file, and no email leaves."""

    def __init__(self) -> None:
        # A test reads here what was sent.
        self.mail = FakeMail()
        self._tickets = MemoryTickets()
        self._customers = MemoryCustomers()

    def tickets(self) -> TicketRepository:
        return self._tickets

    def customers(self) -> CustomerRepository:
        return self._customers

    def send(self) -> Send:
        return self.mail.send
