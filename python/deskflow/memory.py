"""Every part that touches the world, kept in memory."""

from copy import deepcopy
from typing import Any

from deskflow.address import Email
from deskflow.desk import (
    CustomerRepository,
    NotSent,
    Send,
    TicketRepository,
)
from deskflow.messages import Message
from deskflow.state import State


class FakeMail:
    """Keeps every message it gets. Nothing leaves the program."""

    def __init__(self) -> None:
        # Every message that was not refused, oldest first.
        self.sent: list[Message] = []
        self._refused: set[str] = set()

    def refuse(self, address: str) -> None:
        """From now on, refuse every message to this address."""
        self._refused.add(address)

    def send(self, message: Message) -> None:
        """Keep one message, or refuse it as the real send does."""
        if message.to in self._refused:
            raise NotSent(f"{message.to} was refused")
        self.sent.append(message)


class MemoryTickets:
    """Keeps the tickets in a dictionary, only while the program runs."""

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
            if ticket["state"] != State.CLOSED and number not in self._removed
        ]
        return sorted(tickets, key=lambda ticket: ticket["deadline"].due)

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

    def clear(self) -> None:
        """Forget every ticket. The next one is number 1 again."""
        self._kept.clear()
        self._removed.clear()


class MemoryCustomers:
    """Starts with the same two customers that storage.reset writes."""

    def __init__(self) -> None:
        self._kept: dict[str, dict[str, Any]] = {}
        self.reset()

    def reset(self) -> None:
        """Start again with the two customers."""
        self._kept = {
            "ada@example.com": {
                "id": 1,
                "name": "Ada",
                "email": Email("ada@example.com"),
                "plan": "business",
            },
            "ben@example.com": {
                "id": 2,
                "name": "Ben",
                "email": Email("ben@example.com"),
                "plan": "basic",
            },
        }

    def get(self, email: str) -> dict[str, Any] | None:
        return deepcopy(self._kept.get(email))

    def add(self, name: str, email: Email) -> None:
        number = len(self._kept) + 1
        self._kept[email.text] = {
            "id": number,
            "name": name,
            "email": email,
            "plan": "basic",
        }


class MemoryFactory:
    """Keeps everything in memory: no file, and no message leaves."""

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

    def reset(self) -> None:
        """Start again: two customers and no tickets."""
        self._tickets.clear()
        self._customers.reset()

    def close(self) -> None:
        """Nothing to do: no file is open."""
