"""The one place that makes every part and joins them."""

import sqlite3
import time
from collections.abc import Mapping
from dataclasses import dataclass

from deskflow import delivery, storage
from deskflow.desk import Clock, Desk, Send, TicketRepository
from deskflow.vendor.mailer import Mailer


@dataclass(frozen=True)
class App:
    """The parts of Deskflow, made and joined."""

    database: sqlite3.Connection
    tickets: TicketRepository
    send: Send
    clock: Clock
    desk: Desk


@dataclass(frozen=True)
class Family:
    """Parts that belong together: all real, or all for practice."""

    database: str
    deliver: Send
    log: str


def build(settings: Mapping[str, str], deliver: Send | None = None) -> App:
    """Make every part, after the parts that it needs.

    A test passes its own deliver, so that no real email leaves.
    """
    family = choose(settings)
    database = storage.connect(family.database)
    tickets = storage.SqliteTickets(database)
    customers = storage.SqliteCustomers(database)
    send = delivery.logged(deliver or family.deliver, family.log)
    desk = Desk(tickets, customers, send, clock)
    return App(database, tickets, send, clock, desk)


def choose(settings: Mapping[str, str]) -> Family:
    """Choose every part that touches the world, in one decision."""
    mode = settings.get("DESKFLOW_MODE", "real")
    if mode == "real":
        return Family(
            database=settings.get("DESKFLOW_DB", "deskflow.db"),
            deliver=delivery.through(Mailer("deskflow")),
            log=settings.get("DESKFLOW_LOG", "emails.log"),
        )
    if mode == "practice":
        return Family(
            database="practice.db",
            deliver=delivery.pretend,
            log="practice.log",
        )
    raise ValueError(f"DESKFLOW_MODE is real or practice, not {mode}")


def clock() -> int:
    """The real time, in seconds since 1970."""
    return int(time.time())
