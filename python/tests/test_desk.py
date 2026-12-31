"""The desk, tested through a real database in a temporary folder."""

import sqlite3
import time
from collections.abc import Iterator
from contextlib import closing
from pathlib import Path

import pytest

from deskflow import desk, rules, screens, storage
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


def test_a_new_ticket_is_open_and_its_customer_gets_an_email(
    database: sqlite3.Connection,
) -> None:
    number = refund()
    assert rules.status(desk.find(database, number)) == "open"
    assert [(email.to, email.subject) for email in sent] == [
        ("ada@example.com", "Ticket 1: Refund, please")
    ]


def test_an_unknown_address_cannot_open_a_ticket() -> None:
    with pytest.raises(desk.DeskError, match="nobody@example.com"):
        desk.submit(
            "nobody@example.com", "Hello", "login", "low", sent.append
        )
    assert sent == []


def test_a_missing_ticket_is_refused(database: sqlite3.Connection) -> None:
    with pytest.raises(desk.DeskError, match="no ticket 7"):
        desk.find(database, 7)


def test_an_assigned_ticket_is_in_progress(
    database: sqlite3.Connection,
) -> None:
    number = refund()
    desk.assign(number, "Grace", sent.append)
    assert rules.status(desk.find(database, number)) == "in progress"
    assert sent[-1].to == "grace@example.com"


def test_only_an_agent_can_take_a_ticket() -> None:
    number = refund()
    with pytest.raises(desk.DeskError, match="Zoe"):
        desk.assign(number, "Zoe", sent.append)


def test_a_reply_waits_for_the_customer(database: sqlite3.Connection) -> None:
    number = refund()
    desk.assign(number, "Grace", sent.append)
    desk.reply(number, "It is on its way.", sent.append)
    assert (
        rules.status(desk.find(database, number))
        == "waiting for the customer"
    )
    assert sent[-1].to == "ada@example.com"
    assert sent[-1].body.startswith("It is on its way.\n\nGrace\n")


def test_a_ticket_nobody_has_cannot_be_answered() -> None:
    number = refund()
    with pytest.raises(desk.DeskError, match="nobody has ticket 1"):
        desk.reply(number, "It is on its way.", sent.append)


def test_closing_tells_the_customer_and_the_agent(
    database: sqlite3.Connection,
) -> None:
    number = refund()
    desk.assign(number, "Grace", sent.append)
    sent.clear()
    desk.close(number, sent.append)
    assert rules.status(desk.find(database, number)) == "closed"
    assert [email.to for email in sent] == [
        "ada@example.com",
        "grace@example.com",
    ]


def test_every_email_ends_with_the_address() -> None:
    number = refund()
    desk.assign(number, "Grace", sent.append)
    desk.reply(number, "It is on its way.", sent.append)
    desk.close(number, sent.append)
    assert len(sent) == 5
    for email in sent:
        assert email.body.endswith("\n\nDeskflow Ltd, 5 Mill Road, Leeds")


def test_a_page_shows_a_ticket_nobody_has(
    database: sqlite3.Connection,
) -> None:
    assert screens.page(database, refund()).splitlines() == [
        "Ticket 1: Refund, please",
        "  customer  Ada",
        "  team      Billing",
        "  agent     nobody yet",
        "  answer    within 4 h",
        "  status    open",
    ]


def test_the_report_reads_the_open_tickets_and_the_clock(
    database: sqlite3.Connection,
) -> None:
    refund()
    desk.close(refund(), sent.append)
    # A vip ticket has one hour, so it is due soon from the start.
    desk.submit(
        "ada@example.com", "Refund, now", "refund", "vip", sent.append
    )
    assert (
        screens.report(database, int(time.time()))
        == "Open tickets\n  Billing: 2, late 0, soon 1"
    )


def test_an_empty_desk_has_an_empty_report(
    database: sqlite3.Connection,
) -> None:
    assert screens.report(database, int(time.time())) == "Open tickets"


def test_the_poster_lists_the_limits_with_one_number() -> None:
    assert screens.poster().splitlines() == [
        "Answer these first",
        "  A vip ticket: 1 h",
        "  A customer who cannot log in: 4 h",
    ]


WEEKEND = [
    desk.Call("ada@example.com", "The invoice is wrong", "receipt", "normal"),
    desk.Call("ben@example.com", "I cannot log in", "login", "high"),
]


def test_a_list_of_calls_opens_a_ticket_for_each_one() -> None:
    assert desk.enter(WEEKEND, sent.append) == [1, 2]
    assert [email.to for email in sent] == [
        "ada@example.com",
        "ben@example.com",
    ]


def test_one_wrong_call_on_the_list_and_nothing_is_saved(
    database: sqlite3.Connection,
) -> None:
    typo = desk.Call("bne@example.com", "The app is slow", "slow", "normal")
    with pytest.raises(desk.DeskError, match="bne@example.com"):
        desk.enter([*WEEKEND, typo], sent.append)
    assert screens.report(database, int(time.time())) == "Open tickets"
    assert sent == []
