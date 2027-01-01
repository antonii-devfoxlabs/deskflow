"""The one place that makes every part and joins them."""

import time
from collections.abc import Mapping
from dataclasses import dataclass
from typing import Protocol

from deskflow import delivery, storage
from deskflow.desk import (
    Clock,
    CustomerRepository,
    Desk,
    Send,
    TicketRepository,
)
from deskflow.vendor.mailer import Mailer


@dataclass(frozen=True)
class App:
    """The parts of Deskflow, made and joined."""

    tickets: TicketRepository
    send: Send
    clock: Clock
    desk: Desk


class PartsFactory(Protocol):
    """Makes the parts that touch the world.

    They belong together, and all of them see the same data.
    """

    def tickets(self) -> TicketRepository:
        """The place where the tickets are kept."""

    def customers(self) -> CustomerRepository:
        """The customers that the tickets belong to."""

    def send(self) -> Send:
        """The way out for every email."""


class SqliteFactory:
    """Keeps the data in one SQLite file.

    Emails go out through the send that it was given.
    """

    def __init__(self, path: str, send: Send) -> None:
        self._database = storage.connect(path)
        self._send = send

    def tickets(self) -> TicketRepository:
        return storage.SqliteTickets(self._database)

    def customers(self) -> CustomerRepository:
        return storage.SqliteCustomers(self._database)

    def send(self) -> Send:
        return self._send

    def reset(self) -> None:
        """Start again: two customers and no tickets."""
        storage.reset(self._database)

    def close(self) -> None:
        """Close the file. The parts do not work after this."""
        self._database.close()


def build(factory: PartsFactory) -> App:
    """Join the parts of one factory, and no others."""
    tickets = factory.tickets()
    send = factory.send()
    desk = Desk(tickets, factory.customers(), send, clock)
    return App(tickets, send, clock, desk)


def choose(settings: Mapping[str, str]) -> SqliteFactory:
    """Choose every part that touches the world, in one decision."""
    mode = settings.get("DESKFLOW_MODE", "real")
    if mode == "real":
        mail = delivery.through(Mailer("deskflow"))
        log = settings.get("DESKFLOW_LOG", "emails.log")
        return SqliteFactory(
            path=settings.get("DESKFLOW_DB", "deskflow.db"),
            send=delivery.logged(mail, log),
        )
    if mode == "practice":
        return SqliteFactory(
            path="practice.db",
            send=delivery.logged(delivery.pretend, "practice.log"),
        )
    raise ValueError(f"DESKFLOW_MODE is real or practice, not {mode}")


def clock() -> int:
    """The real time, in seconds since 1970."""
    return int(time.time())
