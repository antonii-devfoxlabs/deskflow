"""What only the SQLite storage can show."""

import sqlite3
from collections.abc import Iterator
from contextlib import closing
from pathlib import Path
from typing import Any

import pytest

from deskflow import desk, screens, storage
from deskflow.checklist import Checklist
from deskflow.customer import NotAllowed, NotLoaded
from deskflow.errors import DeskError
from deskflow.memory import FakeMail
from deskflow.state import State
from fakes import FakeClock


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
    call = desk.Call(
        "ada@example.com", "Refund, please", "refund", "high", Checklist([])
    )
    return desk.draft(storage.SqliteCustomers(database), call, 1_000, [])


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


def test_a_page_asks_no_question_about_the_customer(
    tickets: desk.TicketRepository,
    draft: dict[str, Any],
    database: sqlite3.Connection,
) -> None:
    [number] = tickets.add([draft])
    questions: list[str] = []
    database.set_trace_callback(questions.append)
    screens.page(desk.find(tickets, number))
    assert len(questions) == 1
    assert "FROM tickets" in questions[0]


@pytest.mark.parametrize(
    ("priority", "expected"), [("high", 0), ("urgent", 1)]
)
def test_only_an_urgent_message_asks_a_question_about_the_customer(
    tickets: desk.TicketRepository,
    draft: dict[str, Any],
    database: sqlite3.Connection,
    priority: str,
    expected: int,
) -> None:
    [number] = tickets.add([{**draft, "priority": priority}])
    customers = storage.SqliteCustomers(database)
    team = desk.Desk(tickets, customers, FakeMail().send, FakeClock().read)
    questions: list[str] = []
    database.set_trace_callback(questions.append)
    team.assign(number, "Grace")
    about = [text for text in questions if "FROM customers" in text]
    assert len(about) == expected


def test_a_refused_look_asks_no_question_about_the_customer(
    tickets: desk.TicketRepository,
    draft: dict[str, Any],
    database: sqlite3.Connection,
) -> None:
    taken = {**draft, "assignee": "Omar", "state": State.IN_PROGRESS}
    [number] = tickets.add([taken])
    questions: list[str] = []
    database.set_trace_callback(questions.append)
    ticket = desk.find_for(tickets, number, "Mia")
    with pytest.raises(NotAllowed):
        screens.contact(ticket)
    assert len(questions) == 1
    assert "FROM tickets" in questions[0]


def test_a_page_is_still_there_when_its_customer_is_gone(
    tickets: desk.TicketRepository,
    draft: dict[str, Any],
    database: sqlite3.Connection,
) -> None:
    [number] = tickets.add([draft])
    database.execute("DELETE FROM customers")
    ticket = desk.find(tickets, number)
    assert screens.page(ticket).startswith("Ticket 1: Refund, please\n")
    with pytest.raises(NotLoaded):
        screens.contact(ticket)


@pytest.mark.parametrize("step", ["assign", "reply", "close"])
def test_no_step_is_saved_without_its_message(
    tickets: desk.TicketRepository,
    draft: dict[str, Any],
    database: sqlite3.Connection,
    step: str,
) -> None:
    urgent = {**draft, "priority": "urgent", "assignee": "Grace"}
    urgent["state"] = State.IN_PROGRESS
    [number] = tickets.add([urgent])
    customers = storage.SqliteCustomers(database)
    team = desk.Desk(tickets, customers, FakeMail().send, FakeClock().read)
    database.execute("DELETE FROM customers")
    before = tickets.active()
    with pytest.raises(NotLoaded):
        if step == "assign":
            team.assign(number, "Omar")
        elif step == "reply":
            team.reply(number, "Try it again.")
        else:
            team.close(number)
    assert tickets.active() == before


def test_a_ticket_is_still_there_when_the_file_is_opened_again(
    tmp_path: Path, draft: dict[str, Any]
) -> None:
    path = str(tmp_path / "deskflow.db")
    with closing(storage.connect(path)) as today:
        storage.reset(today)
        [number] = storage.SqliteTickets(today).add([draft])
    with closing(storage.connect(path)) as tomorrow:
        ticket = desk.find(storage.SqliteTickets(tomorrow), number)
    assert ticket["subject"] == "Refund, please"


def test_an_older_file_gets_the_new_name_and_keeps_its_ticket(
    tmp_path: Path, draft: dict[str, Any]
) -> None:
    path = str(tmp_path / "deskflow.db")
    with closing(storage.connect(path)) as older:
        storage.reset(older)
        taken = {**draft, "assignee": "Grace", "state": State.IN_PROGRESS}
        [number] = storage.SqliteTickets(older).add([taken])
        # Back to the name that the column had before.
        older.execute(
            "ALTER TABLE tickets RENAME COLUMN agent_name TO assignee"
        )
    with closing(storage.connect(path)) as database:
        ticket = desk.find(storage.SqliteTickets(database), number)
    assert ticket["assignee"] == "Grace"


def test_an_older_file_gets_the_new_flag_and_keeps_its_ticket(
    tmp_path: Path, draft: dict[str, Any]
) -> None:
    path = str(tmp_path / "deskflow.db")
    with closing(storage.connect(path)) as older:
        storage.reset(older)
        [number] = storage.SqliteTickets(older).add([draft])
        # Back to the columns that the table had before.
        older.execute("ALTER TABLE tickets DROP COLUMN reopened")
    with closing(storage.connect(path)) as database:
        ticket = desk.find(storage.SqliteTickets(database), number)
    assert ticket["reopened"] == 0


def test_the_flags_of_an_older_file_become_one_state(
    tmp_path: Path, draft: dict[str, Any]
) -> None:
    path = str(tmp_path / "deskflow.db")
    # Started, waiting, closed and reopened, and the state they become.
    older_flags = [
        ("0, 0, 0, 0", State.OPEN),
        ("1, 0, 0, 0", State.IN_PROGRESS),
        ("1, 1, 0, 0", State.WAITING),
        ("1, 1, 1, 0", State.CLOSED),
        ("1, 1, 0, 1", State.IN_PROGRESS),
    ]
    taken = {**draft, "assignee": "Grace"}
    with closing(storage.connect(path)) as older:
        storage.reset(older)
        numbers = storage.SqliteTickets(older).add([draft] + [taken] * 4)
        older.execute("ALTER TABLE tickets DROP COLUMN state")
        for flag in ["started", "waiting", "closed"]:
            older.execute(f"ALTER TABLE tickets ADD COLUMN {flag} INTEGER")
        for number, (flags, _) in zip(numbers, older_flags):
            older.execute(
                "UPDATE tickets SET (started, waiting, closed, reopened)"
                f" = ({flags}) WHERE id = {number}"
            )
    with closing(storage.connect(path)) as database:
        tickets = storage.SqliteTickets(database)
        states = [desk.find(tickets, number)["state"] for number in numbers]
    assert states == [state for _, state in older_flags]


def test_in_an_older_file_a_ticket_without_an_agent_is_open(
    tmp_path: Path, draft: dict[str, Any]
) -> None:
    path = str(tmp_path / "deskflow.db")
    with closing(storage.connect(path)) as older:
        storage.reset(older)
        [number] = storage.SqliteTickets(older).add([draft])
        older.execute("ALTER TABLE tickets DROP COLUMN state")
        for flag in ["started", "waiting", "closed"]:
            older.execute(f"ALTER TABLE tickets ADD COLUMN {flag} INTEGER")
        older.execute("UPDATE tickets SET started = 1, waiting = 1")
    with closing(storage.connect(path)) as database:
        ticket = desk.find(storage.SqliteTickets(database), number)
    assert ticket["state"] == State.OPEN


def test_a_ticket_on_hold_in_an_older_file_goes_back_to_its_agent(
    tmp_path: Path, draft: dict[str, Any]
) -> None:
    path = str(tmp_path / "deskflow.db")
    held = {
        **draft,
        "state": State.ON_HOLD,
        "assignee": "Omar",
        "company": "Fast Hosting",
    }
    with closing(storage.connect(path)) as older:
        storage.reset(older)
        [number] = storage.SqliteTickets(older).add([held])
        # Back to the columns that the table had before.
        older.execute("ALTER TABLE tickets DROP COLUMN company")
    with closing(storage.connect(path)) as database:
        ticket = desk.find(storage.SqliteTickets(database), number)
    assert ticket["state"] == State.IN_PROGRESS
    assert ticket["assignee"] == "Omar"


def test_an_unknown_state_in_the_file_never_becomes_a_ticket(
    tickets: desk.TicketRepository,
    draft: dict[str, Any],
    database: sqlite3.Connection,
) -> None:
    [number] = tickets.add([draft])
    database.execute("UPDATE tickets SET state = 'lost'")
    with pytest.raises(ValueError, match="lost"):
        tickets.get(number)


def test_a_row_without_what_its_state_needs_never_becomes_a_ticket(
    tickets: desk.TicketRepository,
    draft: dict[str, Any],
    database: sqlite3.Connection,
) -> None:
    [number] = tickets.add([draft])
    database.execute("UPDATE tickets SET state = 'in progress'")
    with pytest.raises(DeskError, match="in progress needs an agent"):
        tickets.get(number)
    database.execute(
        "UPDATE tickets SET state = 'on hold', agent_name = 'Omar'"
    )
    with pytest.raises(DeskError, match="on hold needs a company"):
        tickets.active()


def test_a_field_that_the_state_does_not_have_is_not_read(
    tickets: desk.TicketRepository,
    draft: dict[str, Any],
    database: sqlite3.Connection,
) -> None:
    [number] = tickets.add([draft])
    database.execute("UPDATE tickets SET company = 'Fast Hosting'")
    assert "company" not in desk.find(tickets, number)


def test_a_wrong_deadline_in_the_file_never_becomes_a_ticket(
    tickets: desk.TicketRepository,
    draft: dict[str, Any],
    database: sqlite3.Connection,
) -> None:
    [number] = tickets.add([draft])
    database.execute("UPDATE tickets SET due = opened - 3600")
    with pytest.raises(ValueError, match="is not after 1000"):
        tickets.get(number)
    with pytest.raises(ValueError, match="is not after 1000"):
        tickets.active()
