"""The morning email, tested through a real database."""

import sqlite3
from collections.abc import Iterator
from contextlib import closing

import pytest

from deskflow import morning, storage
from deskflow.desk import AGENTS, Desk
from deskflow.emails import Message
from fakes import FakeMail

# The time at the desk in every test, in seconds since 1970.
NOW = 1_800_000_000


@pytest.fixture
def database() -> Iterator[sqlite3.Connection]:
    with closing(storage.connect(":memory:")) as database:
        storage.reset(database)
        yield database


@pytest.fixture
def mail() -> FakeMail:
    return FakeMail()


@pytest.fixture
def desk(database: sqlite3.Connection, mail: FakeMail) -> Desk:
    return Desk(database, mail.send, lambda: NOW)


def refund(desk: Desk) -> int:
    return desk.submit("ada@example.com", "Refund, please", "refund", "high")


def test_an_agent_gets_a_list_of_their_open_tickets(
    desk: Desk, database: sqlite3.Connection, mail: FakeMail
) -> None:
    first, second = refund(desk), refund(desk)
    desk.assign(first, "Grace")
    desk.assign(second, "Grace")
    desk.reply(second, "It is on its way.")
    mail.sent.clear()
    morning.remind(database, mail.send)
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
    desk: Desk, database: sqlite3.Connection, mail: FakeMail
) -> None:
    number = refund(desk)
    desk.assign(number, "Grace")
    desk.close(number)
    mail.sent.clear()
    morning.remind(database, mail.send)
    assert mail.sent == []


def test_every_agent_of_the_desk_gets_a_list(
    desk: Desk, database: sqlite3.Connection, mail: FakeMail
) -> None:
    for agent in AGENTS:
        desk.assign(refund(desk), agent)
    mail.sent.clear()
    morning.remind(database, mail.send)
    assert [email.to for email in mail.sent] == list(AGENTS.values())


def test_one_refused_email_does_not_stop_the_others(
    desk: Desk, database: sqlite3.Connection, mail: FakeMail
) -> None:
    for agent in AGENTS:
        desk.assign(refund(desk), agent)
    mail.sent.clear()
    mail.refuse("grace@example.com")
    assert morning.remind(database, mail.send) == ["grace@example.com"]
    assert [email.to for email in mail.sent] == [
        "omar@example.com",
        "mia@example.com",
    ]
