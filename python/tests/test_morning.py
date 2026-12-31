"""The morning email, tested through a real database."""

import sqlite3
from collections.abc import Iterator
from contextlib import closing
from pathlib import Path

import pytest

from deskflow import desk, morning, storage
from deskflow.emails import Message

# Every email the desk sends in a test, oldest first.
sent: list[Message] = []


@pytest.fixture(autouse=True)
def database(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> Iterator[sqlite3.Connection]:
    monkeypatch.setenv("DESKFLOW_DB", str(tmp_path / "test.db"))
    sent.clear()
    with closing(storage.connect()) as database:
        storage.reset(database)
        yield database


def refund() -> int:
    return desk.submit(
        "ada@example.com", "Refund, please", "refund", "high", sent.append
    )


def test_an_agent_gets_a_list_of_their_open_tickets(
    database: sqlite3.Connection,
) -> None:
    first, second = refund(), refund()
    desk.assign(first, "Grace", sent.append)
    desk.assign(second, "Grace", sent.append)
    desk.reply(second, "It is on its way.", sent.append)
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
    database: sqlite3.Connection,
) -> None:
    number = refund()
    desk.assign(number, "Grace", sent.append)
    desk.close(number, sent.append)
    sent.clear()
    morning.remind(database, sent.append)
    assert sent == []


def test_every_agent_of_the_desk_gets_a_list(
    database: sqlite3.Connection,
) -> None:
    for agent in desk.AGENTS:
        desk.assign(refund(), agent, sent.append)
    sent.clear()
    morning.remind(database, sent.append)
    assert [email.to for email in sent] == list(desk.AGENTS.values())
