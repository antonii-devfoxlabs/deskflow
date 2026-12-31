"""The edge, tested against the mail provider's stand-in."""

from deskflow.delivery import deliver
from deskflow.emails import Message
from deskflow.vendor.mailer import outbox


def test_deliver_hands_the_email_to_the_provider() -> None:
    outbox.clear()
    deliver(Message("ada@example.com", "Ticket 1", "Hello Ada"))
    assert outbox == [
        {
            "from": "desk@example.com",
            "to": ["ada@example.com"],
            "subject": "Ticket 1",
            "text": "Hello Ada",
        }
    ]
