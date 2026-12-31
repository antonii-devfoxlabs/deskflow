"""The morning email, tested through a real database."""

import sqlite3
from collections.abc import Iterator
from contextlib import closing

import pytest

from deskflow import morning, storage
from deskflow.desk import AGENTS, Desk
from deskflow.emails import Message

# Every email the desk sends in a test, oldest first.
sent: list[Message] = []

# The time at the desk in every test, in seconds since 1970.
NOW = 1_800_000_000


@pytest.fixture
def database(
    monkeypatch: pytest.MonkeyPatch,
) -> Iterator[sqlite3.Connection]:
    monkeypatch.setenv("DESKFLOW_DB", ":memory:")
    with closing(storage.connect()) as database:
        storage.reset(database)
        yield database


@pytest.fixture
def desk(database: sqlite3.Connection) -> Desk:
    sent.clear()
    return Desk(database, sent.append, lambda: NOW)


def refund(desk: Desk) -> int:
    return desk.submit("ada@example.com", "Refund, please", "refund", "high")


def test_an_agent_gets_a_list_of_their_open_tickets(
    desk: Desk, database: sqlite3.Connection
) -> None:
    first, second = refund(desk), refund(desk)
    desk.assign(first, "Grace")
    desk.assign(second, "Grace")
    desk.reply(second, "It is on its way.")
    sent.clear()
    morning.remind(database, sent.append)
    assert sent == [
        Message(
            "grace@example.com",
            "Your open tickets",
            "Ticket 1: Refund, please, in progress\n"
            "Ticket 2: Refund, please, waiting for the customer\n\n"
            "Deskflow Ltd, 5 Mill Road, Leeds",
        )
    ]


def test_an_agent_without_open_tickets_gets_no_list(
    desk: Desk, database: sqlite3.Connection
) -> None:
    number = refund(desk)
    desk.assign(number, "Grace")
    desk.close(number)
    sent.clear()
    morning.remind(database, sent.append)
    assert sent == []


def test_every_agent_of_the_desk_gets_a_list(
    desk: Desk, database: sqlite3.Connection
) -> None:
    for agent in AGENTS:
        desk.assign(refund(desk), agent)
    sent.clear()
    morning.remind(database, sent.append)
    assert [email.to for email in sent] == list(AGENTS.values())
