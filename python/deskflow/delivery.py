"""The edge: hands the desk's emails to the mail provider."""

from collections.abc import Collection

from deskflow.desk import NotSent, Send
from deskflow.emails import Message
from deskflow.vendor.mailer import Mailer, Refused

DESK_EMAIL = "desk@example.com"


def through(mailer: Mailer) -> Send:
    """Make the send that hands every email to this mailer."""

    def deliver(message: Message) -> None:
        try:
            mailer.send(
                sender=DESK_EMAIL,
                to=[message.to],
                subject=message.subject,
                text=message.body,
            )
        except Refused as error:
            raise NotSent(str(error)) from error

    return deliver


def pretend(message: Message) -> None:
    """Take an email as a send does, and send it to nobody."""


def guarded(send: Send, stopped: Collection[str]) -> Send:
    """Stand in front of a send, and refuse every stopped address."""

    def send_or_refuse(message: Message) -> None:
        if message.to in stopped:
            raise NotSent(f"emails to {message.to} are stopped")
        send(message)

    return send_or_refuse


def logged(send: Send, path: str, stopped: Collection[str] = ()) -> Send:
    """Wrap a send, so that every email also gets a line in this file.

    No email goes to a stopped address.
    """

    def send_and_log(message: Message) -> None:
        if message.to not in stopped:
            send(message)
        with open(path, "a", encoding="utf-8") as log:
            log.write(f"{message.to}: {message.subject}\n")

    return send_and_log
