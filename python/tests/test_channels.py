"""The channels, tested against the providers' stand-ins."""

import pytest

from deskflow import channels
from deskflow.desk import NotSent
from deskflow.messages import Message
from deskflow.vendor.chat import Chat, posts
from deskflow.vendor.mailer import Mailer, outbox
from deskflow.vendor.push import Push, alerts
from deskflow.vendor.sms import Sms, texts

BEN = "+44 7700 900456"


def test_an_email_has_a_subject_and_ends_with_the_address() -> None:
    outbox.clear()
    send = channels.email(Mailer("deskflow"))
    send(Message("ada@example.com", "Ticket 1", "Hello Ada"))
    assert outbox == [
        {
            "from": "desk@example.com",
            "to": ["ada@example.com"],
            "subject": "Ticket 1",
            "text": "Hello Ada\n\nDeskflow Ltd, 5 Mill Road, Leeds",
        }
    ]


def test_an_email_says_urgent_in_its_subject() -> None:
    outbox.clear()
    send = channels.email(Mailer("deskflow"))
    send(Message("omar@example.com", "Ticket 1", "Hello", urgent=True))
    assert outbox[-1]["subject"] == "URGENT: Ticket 1"


def test_a_post_starts_with_the_subject_in_bold() -> None:
    posts.clear()
    channels.chat(Chat("deskflow"))(Message("@ada", "Ticket 1", "Hello Ada"))
    assert posts == [{"name": "@ada", "text": "*Ticket 1*\nHello Ada"}]


def test_an_sms_starts_with_our_name() -> None:
    texts.clear()
    channels.sms(Sms("deskflow"))(Message(BEN, "Ticket 2", "Hello Ben"))
    assert texts == [
        {"number": BEN, "words": "Deskflow: Ticket 2. Hello Ben"}
    ]


def test_a_long_text_goes_out_in_parts_and_no_word_is_lost() -> None:
    texts.clear()
    body = " ".join(f"word{number}" for number in range(60))
    channels.sms(Sms("deskflow"))(Message(BEN, "Ticket 2", body))
    parts = [text["words"] for text in texts]
    assert len(parts) == 3
    assert " ".join(parts) == f"Deskflow: Ticket 2. {body}"


def test_a_link_stays_whole_in_a_long_text() -> None:
    texts.clear()
    link = "https://help.example.com/empty-the-cache-on-your-phone"
    body = f"{'word ' * 20}{link}"
    channels.sms(Sms("deskflow"))(Message(BEN, "Ticket 2", body))
    assert texts[-1]["words"] == link


def test_spaces_at_the_end_make_no_empty_sms() -> None:
    texts.clear()
    body = "x" * 140 + " " * 40
    channels.sms(Sms("deskflow"))(Message(BEN, "Ticket 2", body))
    assert len(texts) == 1


def test_a_very_long_word_is_cut_too() -> None:
    texts.clear()
    channels.sms(Sms("deskflow"))(Message(BEN, "Ticket 2", "x" * 400))
    assert sum(text["words"].count("x") for text in texts) == 400


def test_an_urgent_alert_has_the_loud_sound() -> None:
    alerts.clear()
    send = channels.push(Push("deskflow"))
    send(Message("phone-17", "Ticket 1", "Hello", urgent=True))
    assert alerts == [
        {
            "device": "phone-17",
            "title": "Ticket 1",
            "text": "Hello",
            "sound": "critical",
        }
    ]


def test_any_other_alert_has_no_sound() -> None:
    alerts.clear()
    channels.push(Push("deskflow"))(Message("phone-17", "Ticket 1", "Hello"))
    assert alerts[-1]["sound"] == "none"


def test_a_refusal_is_heard_as_not_sent_on_every_channel() -> None:
    for send in [
        channels.email(Mailer("deskflow")),
        channels.chat(Chat("deskflow")),
        channels.sms(Sms("deskflow")),
        channels.push(Push("deskflow")),
    ]:
        with pytest.raises(NotSent, match="nobody"):
            send(Message("nobody", "Ticket 1", "Hello"))
