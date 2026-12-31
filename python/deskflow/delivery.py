"""The edge: hands the desk's emails to the mail provider."""

from deskflow.desk import Send
from deskflow.emails import Message
from deskflow.vendor.mailer import Mailer

DESK_EMAIL = "desk@example.com"


def through(mailer: Mailer) -> Send:
    """Make the send that hands every email to this mailer."""

    def deliver(message: Message) -> None:
        mailer.send(
            sender=DESK_EMAIL,
            to=[message.to],
            subject=message.subject,
            text=message.body,
        )

    return deliver
