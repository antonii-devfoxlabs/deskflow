"""The edge, tested against the providers' stand-ins."""

from pathlib import Path

import pytest

from deskflow import delivery
from deskflow.desk import NotSent, Send
from deskflow.memory import FakeMail
from deskflow.messages import Message
from deskflow.vendor.chat import Chat, posts
from deskflow.vendor.mailer import Mailer, outbox
from deskflow.vendor.sms import Sms, texts


def providers() -> Send:
    """The real send, with a stand-in for every provider."""
    return delivery.through(
        Mailer("deskflow"), Chat("deskflow"), Sms("deskflow")
    )


def test_every_email_goes_to_the_mailer() -> None:
    outbox.clear()
    send = providers()
    send(Message("ada@example.com", "Ticket 1", "Hello Ada"))
    assert outbox == [
        {
            "from": "desk@example.com",
            "to": ["ada@example.com"],
            "subject": "Ticket 1",
            "text": "Hello Ada",
        }
    ]


def test_every_post_goes_to_the_chat() -> None:
    posts.clear()
    providers()(Message("@ada", "Ticket 1", "Hello Ada", "chat"))
    assert posts == [{"name": "@ada", "text": "Hello Ada"}]


def test_every_sms_goes_to_the_phone() -> None:
    texts.clear()
    providers()(Message("+44 7700 900456", "Ticket 2", "Hello Ben", "sms"))
    assert texts == [{"number": "+44 7700 900456", "words": "Hello Ben"}]


@pytest.mark.parametrize("channel", ["email", "chat", "sms"])
def test_a_provider_that_refuses_is_heard_as_not_sent(channel: str) -> None:
    with pytest.raises(NotSent, match="nobody"):
        providers()(Message("nobody", "Ticket 1", "Hello", channel))


def test_the_real_send_and_the_fake_refuse_in_the_same_way() -> None:
    mail = FakeMail()
    mail.refuse("grace")
    for send in [providers(), mail.send]:
        with pytest.raises(NotSent, match="grace"):
            send(Message("grace", "Ticket 1", "Hello Grace"))


def test_a_guarded_send_refuses_a_stopped_address() -> None:
    mail = FakeMail()
    send = delivery.guarded(mail.send, ["omar@example.com"])
    with pytest.raises(NotSent, match="omar@example.com"):
        send(Message("omar@example.com", "Ticket 2 is yours", "Hello Omar"))
    assert mail.sent == []


def test_a_guarded_send_hands_on_every_other_message() -> None:
    mail = FakeMail()
    send = delivery.guarded(mail.send, ["omar@example.com"])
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
    guarded = delivery.guarded(FakeMail().send, ["omar@example.com"])
    send = delivery.logged(guarded, str(log))
    with pytest.raises(NotSent):
        send(Message("omar@example.com", "Ticket 2 is yours", "Hello Omar"))
    assert log.read_text(encoding="utf-8") == (
        "omar@example.com: Ticket 2 is yours (not sent)\n"
    )
