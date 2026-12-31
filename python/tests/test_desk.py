"""The desk, tested through a real database in a temporary folder."""

from contextlib import closing
from pathlib import Path

import pytest

from deskflow import desk, rules, screens, storage
from deskflow.vendor.mailer import outbox


@pytest.fixture(autouse=True)
def fresh_desk(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("DESKFLOW_DB", str(tmp_path / "test.db"))
    storage.reset()
    outbox.clear()


def refund() -> int:
    return desk.submit("ada@example.com", "Refund, please", "refund", "high")


def test_a_new_ticket_is_open_and_its_customer_gets_an_email() -> None:
    number = refund()
    assert rules.status(desk.find(number)) == "open"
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
    assert rules.status(desk.find(number)) == "in progress"
    assert outbox[-1]["to"] == "grace@example.com"


def test_only_an_agent_can_take_a_ticket() -> None:
    number = refund()
    with pytest.raises(desk.DeskError, match="Zoe"):
        desk.assign(number, "Zoe")


def test_a_reply_waits_for_the_customer() -> None:
    number = refund()
    desk.assign(number, "Grace")
    desk.reply(number, "It is on its way.")
    assert rules.status(desk.find(number)) == "waiting for the customer"
    assert outbox[-1]["to"] == "ada@example.com"
    assert outbox[-1]["body"].startswith("It is on its way.\n\nGrace\n")


def test_a_ticket_nobody_has_cannot_be_answered() -> None:
    number = refund()
    with pytest.raises(desk.DeskError, match="nobody has ticket 1"):
        desk.reply(number, "It is on its way.")


def test_closing_tells_the_customer_and_the_agent() -> None:
    number = refund()
    desk.assign(number, "Grace")
    outbox.clear()
    desk.close(number)
    assert rules.status(desk.find(number)) == "closed"
    assert [email["to"] for email in outbox] == [
        "ada@example.com",
        "grace@example.com",
    ]


def test_every_email_ends_with_the_address() -> None:
    number = refund()
    desk.assign(number, "Grace")
    desk.reply(number, "It is on its way.")
    desk.close(number)
    assert len(outbox) == 5
    for email in outbox:
        assert email["body"].endswith("\n\nDeskflow Ltd, 5 Mill Road, Leeds")


def test_a_page_shows_a_ticket_nobody_has() -> None:
    assert screens.page(refund()).splitlines() == [
        "Ticket 1: Refund, please",
        "  customer  Ada",
        "  team      Billing",
        "  agent     nobody yet",
        "  answer    within 4 h",
        "  status    open",
    ]


def test_the_report_counts_open_and_late_tickets() -> None:
    refund()
    answered = refund()
    desk.assign(answered, "Grace")
    desk.reply(answered, "It is on its way.")
    desk.close(refund())
    # The desk reads the real clock, so late tickets are made by hand.
    with closing(storage.connect()) as database:
        database.execute("UPDATE tickets SET due = 0")
    assert screens.report() == "Open tickets\n  Billing: 2, late 1"


def test_an_empty_desk_has_an_empty_report() -> None:
    assert screens.report() == "Open tickets"


def test_the_poster_lists_the_limits_with_one_number() -> None:
    assert screens.poster().splitlines() == [
        "Answer these first",
        "  A vip ticket: 1 h",
        "  A customer who cannot log in: 4 h",
    ]
