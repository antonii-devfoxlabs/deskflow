"""The wiring, tested with settings of the test's own."""

from contextlib import closing
from pathlib import Path

from deskflow import morning, storage, wiring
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
