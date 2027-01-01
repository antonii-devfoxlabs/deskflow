"""The wiring, tested with settings of the test's own."""

from contextlib import closing
from pathlib import Path

import pytest

from deskflow import morning, storage, wiring
from deskflow.vendor.mailer import outbox
from fakes import FakeMail


def test_the_desk_and_the_morning_use_the_same_parts(tmp_path: Path) -> None:
    log = tmp_path / "emails.log"
    mail = FakeMail()
    app = wiring.build(
        {"DESKFLOW_DB": ":memory:", "DESKFLOW_LOG": str(log)}, mail.send
    )
    with closing(app.database) as database:
        storage.reset(database)
        number = app.desk.submit(
            "ada@example.com", "Refund, please", "refund", "high"
        )
        app.desk.assign(number, "Grace")
        morning.remind(app.tickets, app.send)
    assert log.read_text(encoding="utf-8").splitlines() == [
        "ada@example.com: Ticket 1: Refund, please",
        "grace@example.com: Ticket 1 is yours",
        "grace@example.com: Your open tickets",
    ]
    assert len(mail.sent) == 3


def test_a_closed_ticket_is_in_no_morning_email(tmp_path: Path) -> None:
    mail = FakeMail()
    app = wiring.build(
        {"DESKFLOW_LOG": str(tmp_path / "emails.log")}, mail.send
    )
    with closing(app.database) as database:
        storage.reset(database)
        number = app.desk.submit(
            "ada@example.com", "Refund, please", "refund", "high"
        )
        app.desk.assign(number, "Grace")
        app.desk.close(number)
        mail.sent.clear()
        morning.remind(app.tickets, app.send)
    assert mail.sent == []


def test_a_practice_touches_nothing_of_the_real_desk(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.chdir(tmp_path)
    outbox.clear()
    settings = {"DESKFLOW_MODE": "practice", "DESKFLOW_DB": "deskflow.db"}
    app = wiring.build(settings)
    with closing(app.database) as database:
        storage.reset(database)
        app.desk.submit("ada@example.com", "Refund, please", "refund", "high")
    assert outbox == []
    files = sorted(file.name for file in tmp_path.iterdir())
    assert files == ["practice.db", "practice.log"]


def test_a_mode_that_nobody_knows_is_refused() -> None:
    with pytest.raises(ValueError, match="not practise"):
        wiring.build({"DESKFLOW_MODE": "practise"})
