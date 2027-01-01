"""The wiring: one factory brings every part that touches the world."""

from contextlib import closing
from pathlib import Path

import pytest

from deskflow import morning, wiring
from deskflow.memory import MemoryFactory
from deskflow.vendor.mailer import outbox


def test_the_desk_and_the_morning_use_the_same_parts() -> None:
    factory = MemoryFactory()
    app = wiring.build(factory)
    number = app.desk.submit(
        "ada@example.com", "Refund, please", "refund", "high"
    )
    app.desk.assign(number, "Grace")
    morning.remind(app.tickets, app.send)
    assert [(email.to, email.subject) for email in factory.mail.sent] == [
        ("ada@example.com", "Ticket 1: Refund, please"),
        ("grace@example.com", "Ticket 1 is yours"),
        ("grace@example.com", "Your open tickets"),
    ]


def test_a_closed_ticket_is_in_no_morning_email() -> None:
    factory = MemoryFactory()
    app = wiring.build(factory)
    number = app.desk.submit(
        "ada@example.com", "Refund, please", "refund", "high"
    )
    app.desk.assign(number, "Grace")
    app.desk.close(number)
    factory.mail.sent.clear()
    morning.remind(app.tickets, app.send)
    assert factory.mail.sent == []


def test_a_practice_touches_nothing_of_the_real_desk(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.chdir(tmp_path)
    outbox.clear()
    settings = {"DESKFLOW_MODE": "practice", "DESKFLOW_DB": "deskflow.db"}
    with closing(wiring.choose(settings)) as factory:
        factory.reset()
        app = wiring.build(factory)
        app.desk.submit("ada@example.com", "Refund, please", "refund", "high")
    assert outbox == []
    files = sorted(file.name for file in tmp_path.iterdir())
    assert files == ["practice.db", "practice.log"]
    log = Path("practice.log").read_text(encoding="utf-8")
    assert log == "ada@example.com: Ticket 1: Refund, please\n"


def test_a_mode_that_nobody_knows_is_refused() -> None:
    with pytest.raises(ValueError, match="not practise"):
        wiring.choose({"DESKFLOW_MODE": "practise"})
