"""The way of a message, from the desk to its channel."""

from pathlib import Path

import pytest

from deskflow import channels, delivery
from deskflow.address import Email
from deskflow.desk import NotSent
from deskflow.memory import FakeMail
from deskflow.messages import Message
from deskflow.vendor.mailer import Mailer


def test_every_person_is_reached_on_their_own_channel() -> None:
    sends = {name: FakeMail() for name in ["email", "chat", "sms", "push"]}
    send = delivery.reach({name: fake.send for name, fake in sends.items()})
    for person in ["ada", "ben", "grace", "omar"]:
        send(Message(f"{person}@example.com", "Ticket 1", "Hello"))
    assert {name: fake.sent for name, fake in sends.items()} == {
        "chat": [Message("@ada", "Ticket 1", "Hello")],
        "sms": [Message("+44 7700 900456", "Ticket 1", "Hello")],
        "push": [Message("phone-17", "Ticket 1", "Hello")],
        "email": [Message("omar@example.com", "Ticket 1", "Hello")],
    }


def test_the_real_send_and_the_fake_refuse_in_the_same_way() -> None:
    mail = FakeMail()
    mail.refuse("grace")
    for send in [channels.email(Mailer("deskflow")), mail.send]:
        with pytest.raises(NotSent, match="grace"):
            send(Message("grace", "Ticket 1", "Hello Grace"))


def test_a_guarded_send_refuses_a_stopped_address() -> None:
    mail = FakeMail()
    send = delivery.guarded(mail.send, [Email("omar@example.com")])
    with pytest.raises(NotSent, match="omar@example.com"):
        send(Message("omar@example.com", "Ticket 2 is yours", "Hello Omar"))
    assert mail.sent == []


def test_a_guarded_send_hands_on_every_other_message() -> None:
    mail = FakeMail()
    send = delivery.guarded(mail.send, [Email("omar@example.com")])
    hello = Message("grace@example.com", "Ticket 1 is yours", "Hello Grace")
    send(hello)
    assert mail.sent == [hello]


def test_a_logged_send_sends_and_writes_a_line(tmp_path: Path) -> None:
    mail = FakeMail()
    log = tmp_path / "messages.log"
    send = delivery.logged(mail.send, str(log))
    hello = Message("ada@example.com", "Ticket 1", "Hello Ada")
    send(hello)
    send(hello)
    assert mail.sent == [hello, hello]
    assert log.read_text(encoding="utf-8").splitlines() == [
        "ada@example.com: Ticket 1",
        "ada@example.com: Ticket 1",
    ]


def test_a_logged_send_shows_a_refused_message_and_hands_on_the_no(
    tmp_path: Path,
) -> None:
    log = tmp_path / "messages.log"
    guarded = delivery.guarded(FakeMail().send, [Email("omar@example.com")])
    send = delivery.logged(guarded, str(log))
    with pytest.raises(NotSent):
        send(Message("omar@example.com", "Ticket 2 is yours", "Hello Omar"))
    assert log.read_text(encoding="utf-8") == (
        "omar@example.com: Ticket 2 is yours (not sent)\n"
    )
