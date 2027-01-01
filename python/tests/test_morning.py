"""The morning email, tested through a real database."""

import sqlite3
from collections.abc import Iterator
from contextlib import closing

import pytest

from deskflow import morning, storage
from deskflow.desk import AGENTS, Desk, TicketRepository
from deskflow.emails import Message
from fakes import FakeClock, FakeMail


@pytest.fixture
def database() -> Iterator[sqlite3.Connection]:
    with closing(storage.connect(":memory:")) as database:
        storage.reset(database)
        yield database


@pytest.fixture
def tickets(database: sqlite3.Connection) -> TicketRepository:
    return storage.SqliteTickets(database)


@pytest.fixture
def mail() -> FakeMail:
    return FakeMail()


@pytest.fixture
def desk(
    database: sqlite3.Connection, tickets: TicketRepository, mail: FakeMail
) -> Desk:
    customers = storage.SqliteCustomers(database)
    return Desk(tickets, customers, mail.send, FakeClock().read)


def refund(desk: Desk) -> int:
    return desk.submit("ada@example.com", "Refund, please", "refund", "high")


def test_an_agent_gets_a_list_of_their_open_tickets(
    desk: Desk, tickets: TicketRepository, mail: FakeMail
) -> None:
    first, second = refund(desk), refund(desk)
    desk.assign(first, "Grace")
    desk.assign(second, "Grace")
    desk.reply(second, "It is on its way.")
    mail.sent.clear()
    morning.remind(tickets, mail.send)
    assert mail.sent == [
        Message(
            "grace@example.com",
            "Your open tickets",
            "Ticket 1: Refund, please, in progress\n"
            "Ticket 2: Refund, please, waiting for the customer\n\n"
            "Deskflow Ltd, 5 Mill Road, Leeds",
        )
    ]


def test_an_agent_without_open_tickets_gets_no_list(
    desk: Desk, tickets: TicketRepository, mail: FakeMail
) -> None:
    number = refund(desk)
    desk.assign(number, "Grace")
    desk.close(number)
    mail.sent.clear()
    morning.remind(tickets, mail.send)
    assert mail.sent == []


def test_every_agent_of_the_desk_gets_a_list(
    desk: Desk, tickets: TicketRepository, mail: FakeMail
) -> None:
    for agent in AGENTS:
        desk.assign(refund(desk), agent)
    mail.sent.clear()
    morning.remind(tickets, mail.send)
    assert [email.to for email in mail.sent] == list(AGENTS.values())


def test_one_refused_email_does_not_stop_the_others(
    desk: Desk, tickets: TicketRepository, mail: FakeMail
) -> None:
    for agent in AGENTS:
        desk.assign(refund(desk), agent)
    mail.sent.clear()
    mail.refuse("grace@example.com")
    assert morning.remind(tickets, mail.send) == ["grace@example.com"]
    assert [email.to for email in mail.sent] == [
        "omar@example.com",
        "mia@example.com",
    ]


def test_a_list_starts_with_the_most_urgent_ticket(
    desk: Desk, tickets: TicketRepository, mail: FakeMail
) -> None:
    slow = desk.submit("ada@example.com", "It is slow", "slow", "normal")
    desk.assign(slow, "Grace")
    desk.assign(refund(desk), "Grace")
    morning.remind(tickets, mail.send)
    assert mail.sent[-1].body.splitlines()[:2] == [
        "Ticket 2: Refund, please, in progress",
        "Ticket 1: It is slow, in progress",
    ]


def test_a_removed_ticket_is_in_no_list(
    desk: Desk, tickets: TicketRepository, mail: FakeMail
) -> None:
    first, duplicate = refund(desk), refund(desk)
    desk.assign(first, "Grace")
    desk.assign(duplicate, "Grace")
    desk.remove(duplicate)
    mail.sent.clear()
    morning.remind(tickets, mail.send)
    lists = "\n".join(email.body for email in mail.sent)
    assert "Ticket 1" in lists
    assert "Ticket 2" not in lists
