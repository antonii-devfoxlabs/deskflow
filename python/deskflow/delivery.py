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


def logged(send: Send, path: str) -> Send:
    """Wrap a send, so that every email also gets a line in this file.

    A refused email gets a line too. The caller still hears the refusal.
    """

    def write(line: str) -> None:
        with open(path, "a", encoding="utf-8") as log:
            log.write(f"{line}\n")

    def send_and_log(message: Message) -> None:
        line = f"{message.to}: {message.subject}"
        try:
            send(message)
        except NotSent:
            write(f"{line} (not sent)")
            raise
        write(line)

    return send_and_log
