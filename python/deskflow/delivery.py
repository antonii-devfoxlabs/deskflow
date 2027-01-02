"""The edge: the way of a message, from the desk to its channel."""

import copy
from collections.abc import Collection, Mapping

from deskflow import contacts
from deskflow.address import Email
from deskflow.desk import NotSent, Send
from deskflow.messages import Message
from deskflow.vendor.chat import posts
from deskflow.vendor.mailer import outbox
from deskflow.vendor.push import alerts
from deskflow.vendor.sms import texts


def reach(channels: Mapping[str, Send]) -> Send:
    """Make the send that takes the channel each person wants."""

    def deliver(message: Message) -> None:
        contact = contacts.find(message.to)
        send = channels[contact.channel]
        send(copy.replace(message, to=contact.to))

    return deliver


def sent() -> str:
    """How many messages the providers got since the program started."""
    counts = f"email {len(outbox)}, chat {len(posts)}, SMS {len(texts)}"
    return f"Sent: {counts}, push {len(alerts)}"


def pretend(message: Message) -> None:
    """Take a message as a send does, and send it to nobody."""


def guarded(send: Send, stopped: Collection[Email]) -> Send:
    """Stand in front of a send, and refuse every stopped address."""

    def send_or_refuse(message: Message) -> None:
        if any(email.text == message.to for email in stopped):
            raise NotSent(f"messages to {message.to} are stopped")
        send(message)

    return send_or_refuse


def logged(send: Send, path: str) -> Send:
    """Wrap a send, so that every message also gets a line in this file.

    A refused message gets a line too. The caller still hears the refusal.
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
