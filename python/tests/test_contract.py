"""What the desk relies on, asked of every storage."""

import sqlite3
from collections.abc import Iterator
from contextlib import closing
from typing import Any

import pytest

from deskflow import desk, storage
from deskflow.address import Email
from deskflow.checklist import Checklist
from deskflow.deadline import SlaDeadline
from deskflow.memory import MemoryCustomers, MemoryTickets
from deskflow.state import State


@pytest.fixture
def database() -> Iterator[sqlite3.Connection]:
    with closing(storage.connect(":memory:")) as database:
        storage.reset(database)
        yield database


@pytest.fixture(params=["memory", "sqlite"])
def tickets(
    request: pytest.FixtureRequest, database: sqlite3.Connection
) -> desk.TicketRepository:
    if request.param == "sqlite":
        return storage.SqliteTickets(database)
    return MemoryTickets()


def draft(priority: str = "high") -> dict[str, Any]:
    call = desk.Call(
        "ada@example.com", "Refund, please", "refund", priority, Checklist([])
    )
    return desk.draft(MemoryCustomers(), call, now=1_000)


def test_a_ticket_comes_back_as_it_was_kept(
    tickets: desk.TicketRepository,
) -> None:
    [number] = tickets.add([draft()])
    assert tickets.get(number) == {**draft(), "id": number}
    changed = {
        **draft(),
        "id": number,
        "subject": "Refund for order 1042",
        "assignee": "Grace",
        "state": State.IN_PROGRESS,
        "deadline": SlaDeadline(1_000, 2_000),
    }
    tickets.save(changed)
    assert tickets.get(number) == changed


def test_only_save_keeps_a_change(tickets: desk.TicketRepository) -> None:
    [number] = tickets.add([draft()])
    ticket = desk.find(tickets, number)
    ticket["subject"] = "Refund for order 1042"
    assert desk.find(tickets, number)["subject"] == "Refund, please"
    tickets.save(ticket)
    ticket["subject"] = "Something else"
    assert desk.find(tickets, number)["subject"] == "Refund for order 1042"


def test_the_active_tickets_come_most_urgent_first(
    tickets: desk.TicketRepository,
) -> None:
    slow, closed, fast = tickets.add(
        [draft("normal"), draft("vip"), draft("vip")]
    )
    tickets.save({**desk.find(tickets, closed), "state": State.CLOSED})
    assert [
        (ticket["id"], ticket["customer"]) for ticket in tickets.active()
    ] == [(fast, 1), (slow, 1)]


def test_a_removed_ticket_is_hidden_and_its_number_stays_taken(
    tickets: desk.TicketRepository,
) -> None:
    mistake, other = tickets.add([draft(), draft()])
    tickets.remove(mistake)
    assert tickets.get(mistake) is None
    assert [ticket["id"] for ticket in tickets.active()] == [other]
    [new] = tickets.add([draft()])
    assert new not in [mistake, other]


def test_every_storage_knows_the_same_customers(
    database: sqlite3.Connection,
) -> None:
    storages: list[desk.CustomerRepository] = [
        MemoryCustomers(),
        storage.SqliteCustomers(database),
    ]
    for customers in storages:
        assert customers.get("ada@example.com") == {
            "id": 1,
            "name": "Ada",
            "email": Email("ada@example.com"),
            "plan": "business",
        }
        assert customers.get("ben@example.com") == {
            "id": 2,
            "name": "Ben",
            "email": Email("ben@example.com"),
            "plan": "basic",
        }
        assert customers.get("nobody@example.com") is None


def test_every_storage_adds_a_customer(database: sqlite3.Connection) -> None:
    storages: list[desk.CustomerRepository] = [
        MemoryCustomers(),
        storage.SqliteCustomers(database),
    ]
    for customers in storages:
        customers.add("Cleo", Email("cleo@example.com"))
        assert customers.get("cleo@example.com") == {
            "id": 3,
            "name": "Cleo",
            "email": Email("cleo@example.com"),
            "plan": "basic",
        }
