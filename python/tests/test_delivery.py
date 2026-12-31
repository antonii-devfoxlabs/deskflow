"""The edge, tested against the mail provider's stand-in."""

from deskflow import delivery
from deskflow.emails import Message
from deskflow.vendor.mailer import Mailer, outbox


def test_every_email_goes_to_the_mailer_that_was_passed_in() -> None:
    outbox.clear()
    send = delivery.through(Mailer("deskflow"))
    send(Message("ada@example.com", "Ticket 1", "Hello Ada"))
    assert outbox == [
        {
            "from": "desk@example.com",
            "to": ["ada@example.com"],
            "subject": "Ticket 1",
            "text": "Hello Ada",
        }
    ]
