"""The desk, tested through a real database in a temporary folder."""

from contextlib import closing
from pathlib import Path

import pytest

from deskflow import desk
from deskflow.vendor.mailer import outbox


@pytest.fixture(autouse=True)
def fresh_desk(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("DESKFLOW_DB", str(tmp_path / "test.db"))
    desk.reset()
    outbox.clear()


def refund() -> int:
    return desk.submit("ada@example.com", "Refund, please", "refund", "high")


def test_a_category_goes_to_its_team() -> None:
    assert desk.route("payments", "normal") == "Billing"
    assert desk.route("crash", "normal") == "Technical"


def test_an_unknown_category_goes_to_general() -> None:
    assert desk.route("parking", "normal") == "General"


def test_an_urgent_ticket_goes_to_the_team_on_call() -> None:
    assert desk.route("refund", "urgent") == "On call"


def test_priority_and_plan_set_the_hours_to_answer() -> None:
    priorities = ["urgent", "high", "normal", "low"]
    assert [desk.hours(name, "basic") for name in priorities] == [
        2,
        8,
        24,
        72,
    ]
    assert [desk.hours(name, "business") for name in priorities] == [
        1,
        4,
        12,
        36,
    ]


def test_a_new_ticket_is_open_and_its_customer_gets_an_email() -> None:
    number = refund()
    assert desk.status(desk.find(number)) == "open"
    assert [(email["to"], email["subject"]) for email in outbox] == [
        ("ada@example.com", "Ticket 1: Refund, please")
    ]


def test_an_unknown_address_cannot_open_a_ticket() -> None:
    with pytest.raises(desk.DeskError, match="nobody@example.com"):
        desk.submit("nobody@example.com", "Hello", "login", "low")
    assert outbox == []


def test_a_missing_ticket_is_refused() -> None:
    with pytest.raises(desk.DeskError, match="no ticket 7"):
        desk.find(7)


def test_an_assigned_ticket_is_in_progress() -> None:
    number = refund()
    desk.assign(number, "Grace")
    assert desk.status(desk.find(number)) == "in progress"
    assert outbox[-1]["to"] == "grace@example.com"


def test_only_an_agent_can_take_a_ticket() -> None:
    number = refund()
    with pytest.raises(desk.DeskError, match="Zoe"):
        desk.assign(number, "Zoe")


def test_a_reply_waits_for_the_customer() -> None:
    number = refund()
    desk.assign(number, "Grace")
    desk.reply(number, "It is on its way.")
    assert desk.status(desk.find(number)) == "waiting for the customer"
    assert outbox[-1]["to"] == "ada@example.com"
    assert outbox[-1]["body"] == "It is on its way.\n\nGrace"


def test_a_ticket_nobody_has_cannot_be_answered() -> None:
    number = refund()
    with pytest.raises(desk.DeskError, match="nobody has ticket 1"):
        desk.reply(number, "It is on its way.")


def test_closing_tells_the_customer_and_the_agent() -> None:
    number = refund()
    desk.assign(number, "Grace")
    outbox.clear()
    desk.close(number)
    assert desk.status(desk.find(number)) == "closed"
    assert [email["to"] for email in outbox] == [
        "ada@example.com",
        "grace@example.com",
    ]


def test_a_page_shows_a_ticket_nobody_has() -> None:
    assert desk.page(refund()).splitlines() == [
        "Ticket 1: Refund, please",
        "  customer  Ada",
        "  team      Billing",
        "  agent     nobody yet",
        "  answer    within 4 hours",
        "  status    open",
    ]


def test_the_report_counts_open_and_late_tickets() -> None:
    refund()
    answered = refund()
    desk.assign(answered, "Grace")
    desk.reply(answered, "It is on its way.")
    desk.close(refund())
    # The desk reads the real clock, so late tickets are made by hand.
    with closing(desk.connect()) as database:
        database.execute("UPDATE tickets SET due = 0")
    assert desk.report() == "Open tickets\n  Billing: 2, late 1"


def test_an_empty_desk_has_an_empty_report() -> None:
    assert desk.report() == "Open tickets"
