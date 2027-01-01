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


def build(settings: Mapping[str, str], deliver: Send | None = None) -> App:
    """Make every part, after the parts that it needs.

    A test passes its own deliver, so that no real email leaves.
    """
    database = storage.connect(settings.get("DESKFLOW_DB", "deskflow.db"))
    tickets = storage.SqliteTickets(database)
    customers = storage.SqliteCustomers(database)
    if deliver is None:
        deliver = mail(settings)
    send = delivery.logged(
        deliver, settings.get("DESKFLOW_LOG", "emails.log")
    )
    desk = Desk(tickets, customers, send, clock)
    return App(database, tickets, send, clock, desk)


def mail(settings: Mapping[str, str]) -> Send:
    """The real mail, or one that only pretends to send."""
    if settings.get("DESKFLOW_MAIL") == "pretend":
        return delivery.pretend
    return delivery.through(Mailer("deskflow"))


def clock() -> int:
    """The real time, in seconds since 1970."""
    return int(time.time())
