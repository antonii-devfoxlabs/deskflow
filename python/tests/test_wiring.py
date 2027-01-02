"""The wiring: one factory brings every part that touches the world."""

from contextlib import closing
from pathlib import Path

import pytest

from deskflow import delivery, desk, messages, morning, wiring
from deskflow.address import Email
from deskflow.checklist import Checklist
from deskflow.guard import NotOpen
from deskflow.memory import MemoryFactory
from deskflow.messages import Message
from deskflow.state import State
from deskflow.vendor.chat import posts
from deskflow.vendor.mailer import outbox
from deskflow.vendor.push import alerts
from deskflow.vendor.sms import texts

CALL = desk.Call(
    "ben@example.com", "The app is slow", "slow", "normal", Checklist([])
)


def test_the_desk_and_the_morning_use_the_same_parts() -> None:
    factory = MemoryFactory()
    app = wiring.build(factory)
    number = app.desk.submit(
        "ada@example.com", "Refund, please", "refund", "high"
    )
    app.desk.assign(number, "Grace")
    morning.remind(app.tickets, app.send)
    assert [(each.to, each.subject) for each in factory.mail.sent] == [
        ("ada@example.com", "Ticket 1: Refund, please"),
        ("grace@example.com", "Ticket 1 is yours"),
        ("grace@example.com", "Your open tickets"),
    ]


def test_a_closed_ticket_is_in_no_morning_message() -> None:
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
    with closing(wiring.choose({"DESKFLOW_MODE": "practice"})) as factory:
        factory.reset()
        app = wiring.build(factory)
        app.desk.submit("ada@example.com", "Refund, please", "refund", "high")
    assert outbox == []
    files = sorted(file.name for file in tmp_path.iterdir())
    assert files == ["practice.db", "practice.log"]
    log = Path("practice.log").read_text(encoding="utf-8")
    assert log == "ada@example.com: Ticket 1: Refund, please\n"


@pytest.mark.parametrize("mode", ["real", "practice"])
def test_a_stopped_address_is_refused_in_both_modes(
    mode: str, tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.chdir(tmp_path)
    settings = {
        "DESKFLOW_MODE": mode,
        "DESKFLOW_STOPPED": "omar@example.com mia@example.com",
    }
    with closing(wiring.choose(settings)) as factory:
        send = factory.send()
        for name in ["omar", "mia"]:
            with pytest.raises(desk.NotSent, match="stopped"):
                send(Message(f"{name}@example.com", "Hello", "Hello"))
        send(Message("grace@example.com", "Hello", "Hello"))


def test_a_wrong_word_in_the_setting_stops_the_program() -> None:
    settings = {"DESKFLOW_STOPPED": "ben@example.com,mia@example.com"}
    with pytest.raises(ValueError, match="is not an email address"):
        wiring.choose(settings)


def test_a_stopped_person_is_reached_on_no_channel(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.chdir(tmp_path)
    texts.clear()
    settings = {"DESKFLOW_STOPPED": "ben@example.com"}
    hello = Message("ben@example.com", "Hello", "Hello")
    with closing(wiring.choose(settings)) as factory:
        send = factory.send()
        with pytest.raises(desk.NotSent, match="stopped"):
            send(hello)
    assert texts == []


def test_every_kind_of_message_goes_out_on_every_channel(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.chdir(tmp_path)
    for provided in [outbox, posts, texts, alerts]:
        provided.clear()
    with closing(wiring.choose({})) as factory:
        factory.reset()
        app = wiring.build(factory)
        ticket = {
            **desk.draft(factory.customers(), CALL, 0, []),
            "id": 1,
            "state": State.IN_PROGRESS,
            "assignee": "Omar",
        }
        for name in ["omar", "ada", "ben", "grace"]:
            to = f"{name}@example.com"
            reader = {
                **ticket,
                "customer": {**ticket["customer"], "email": Email(to)},
            }
            app.send(messages.opened(reader))
            app.send(messages.assigned(reader, to))
            app.send(messages.answered(reader, "Try it again now."))
            app.send(messages.closed(reader, to))
            app.send(messages.reminded([(reader, "open")], to))
    counts = [len(sent) for sent in [outbox, posts, texts, alerts]]
    assert counts == [5, 5, 5, 5]


def test_an_urgent_ticket_says_so_in_an_email(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.chdir(tmp_path)
    with closing(wiring.choose({})) as factory:
        factory.reset()
        app = wiring.build(factory)
        number = app.desk.submit(
            "ada@example.com", "It is down", "crash", "urgent"
        )
        app.desk.assign(number, "Omar")
    assert outbox[-1]["subject"] == "URGENT: Ticket 1 is yours"


def test_an_old_setting_moves_no_file(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.chdir(tmp_path)
    with closing(wiring.choose({"DESKFLOW_DB": "practice.db"})) as factory:
        factory.reset()
        app = wiring.build(factory)
        app.desk.submit("ada@example.com", "Refund, please", "refund", "high")
    files = sorted(file.name for file in tmp_path.iterdir())
    assert files == ["deskflow.db", "messages.log"]


def test_reset_empties_a_desk_that_is_already_built() -> None:
    factories: list[wiring.ProgramFactory] = [
        MemoryFactory(),
        wiring.SqliteFactory(":memory:", delivery.pretend),
    ]
    for factory in factories:
        with closing(factory):
            factory.reset()
            app = wiring.build(factory)
            number = app.desk.submit(
                "ada@example.com", "Refund, please", "refund", "high"
            )
            factory.reset()
            assert app.tickets.get(number) is None


def test_a_reader_shows_a_ticket_and_saves_none() -> None:
    factory = MemoryFactory()
    app = wiring.build(factory)
    number = app.desk.submit(
        "ada@example.com", "Refund, please", "refund", "high"
    )
    tickets = wiring.reader(factory)
    ticket = desk.find(tickets, number)
    assert ticket["subject"] == "Refund, please"
    with pytest.raises(NotOpen, match="save is not open here"):
        tickets.save({**ticket, "subject": "Refund"})


def test_a_mode_that_nobody_knows_is_refused() -> None:
    with pytest.raises(ValueError, match="not practise"):
        wiring.choose({"DESKFLOW_MODE": "practise"})
