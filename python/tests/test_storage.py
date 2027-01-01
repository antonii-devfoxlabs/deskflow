"""The tickets in SQLite: what the collection promises."""

import sqlite3
from collections.abc import Iterator
from contextlib import closing
from typing import Any

import pytest

from deskflow import desk, storage


@pytest.fixture
def database() -> Iterator[sqlite3.Connection]:
    with closing(storage.connect(":memory:")) as database:
        storage.reset(database)
        yield database


@pytest.fixture
def tickets(database: sqlite3.Connection) -> desk.TicketRepository:
    return storage.SqliteTickets(database)


@pytest.fixture
def draft(database: sqlite3.Connection) -> dict[str, Any]:
    call = desk.Call("ada@example.com", "Refund, please", "refund", "high")
    return desk.draft(storage.SqliteCustomers(database), call, now=1_000)


def test_a_saved_ticket_comes_back_as_it_was(
    tickets: desk.TicketRepository, draft: dict[str, Any]
) -> None:
    [number] = tickets.add([draft])
    changed = {
        **draft,
        "id": number,
        "subject": "Refund for order 1042",
        "assignee": "Grace",
        "started": 1,
        "due": 2_000,
    }
    tickets.save(changed)
    assert tickets.get(number) == changed


def test_one_broken_draft_and_no_ticket_is_added(
    tickets: desk.TicketRepository, draft: dict[str, Any]
) -> None:
    broken = {**draft, "subject": None}
    with pytest.raises(sqlite3.IntegrityError):
        tickets.add([draft, broken])
    assert tickets.active() == []


def test_the_database_keeps_a_removed_ticket(
    tickets: desk.TicketRepository,
    draft: dict[str, Any],
    database: sqlite3.Connection,
) -> None:
    [number] = tickets.add([draft])
    tickets.remove(number)
    assert tickets.get(number) is None
    assert tickets.active() == []
    assert len(database.execute("SELECT id FROM tickets").fetchall()) == 1
