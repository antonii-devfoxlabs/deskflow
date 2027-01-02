"""The one place that makes every part and joins them."""

import time
from collections.abc import Mapping
from dataclasses import dataclass
from typing import Protocol

from deskflow import channels, delivery, storage
from deskflow.address import Email
from deskflow.desk import (
    Clock,
    CustomerRepository,
    Desk,
    Send,
    TicketRepository,
)
from deskflow.guard import Guard
from deskflow.memory import MemoryFactory
from deskflow.vendor.chat import Chat
from deskflow.vendor.mailer import Mailer
from deskflow.vendor.push import Push
from deskflow.vendor.sms import Sms

# What a program may ask the tickets for, if it only shows something.
READS = ["get", "active"]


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
        """The way out for every message."""


class ProgramFactory(PartsFactory, Protocol):
    """What a program needs: the parts, a fresh start and an end."""

    def reset(self) -> None:
        """Start again: two customers and no tickets."""

    def close(self) -> None:
        """The program is over. The parts do not work after this."""


class SqliteFactory:
    """Keeps the data in one SQLite file.

    Messages go out through the send that it was given.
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


def reader(factory: PartsFactory) -> TicketRepository:
    """The tickets for a program that only shows something."""
    return Guard(factory.tickets(), READS)


def choose(settings: Mapping[str, str]) -> ProgramFactory:
    """Choose the factory for the place where the program runs."""
    mode = settings.get("DESKFLOW_MODE", "real")
    words = settings.get("DESKFLOW_STOPPED", "").split()
    stopped = [Email(word) for word in words]
    if mode == "real":
        reached = delivery.reach(
            {
                "email": channels.email(Mailer("deskflow")),
                "chat": channels.chat(Chat("deskflow")),
                "sms": channels.sms(Sms("deskflow")),
                "push": channels.push(Push("deskflow")),
            }
        )
        allowed = delivery.guarded(reached, stopped)
        return SqliteFactory(
            path="deskflow.db",
            send=delivery.logged(allowed, "messages.log"),
        )
    if mode == "practice":
        allowed = delivery.guarded(delivery.pretend, stopped)
        return SqliteFactory(
            path="practice.db",
            send=delivery.logged(allowed, "practice.log"),
        )
    if mode == "test":
        return MemoryFactory()
    raise ValueError(f"DESKFLOW_MODE is real, practice or test, not {mode}")


def clock() -> int:
    """The real time, in seconds since 1970."""
    return int(time.time())
