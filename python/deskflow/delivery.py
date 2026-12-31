"""The edge: hands the desk's emails to the mail provider."""

from deskflow.emails import Message
from deskflow.vendor.mailer import Mailer

DESK_EMAIL = "desk@example.com"


def deliver(message: Message) -> None:
    """Hand one email to the mail provider."""
    mailer = Mailer("deskflow")
    mailer.send(
        sender=DESK_EMAIL,
        to=[message.to],
        subject=message.subject,
        text=message.body,
    )
