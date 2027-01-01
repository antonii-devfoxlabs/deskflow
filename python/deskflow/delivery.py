"""The edge: hands the desk's messages to the providers."""

from collections.abc import Collection

from deskflow.desk import NotSent, Send
from deskflow.messages import Message
from deskflow.vendor.chat import Chat, Unknown, posts
from deskflow.vendor.mailer import Mailer, Refused, outbox
from deskflow.vendor.sms import Rejected, Sms, texts

DESK_EMAIL = "desk@example.com"


def through(mailer: Mailer, chat: Chat, sms: Sms) -> Send:
    """Make the send that hands every message to its provider."""

    def deliver(message: Message) -> None:
        try:
            if message.channel == "chat":
                chat.post(message.to, message.body)
            elif message.channel == "sms":
                sms.text(message.to, message.body)
            else:
                mailer.send(
                    sender=DESK_EMAIL,
                    to=[message.to],
                    subject=message.subject,
                    text=message.body,
                )
        except (Refused, Unknown, Rejected) as error:
            raise NotSent(str(error)) from error

    return deliver


def sent() -> str:
    """How many messages the providers got since the program started."""
    return f"Sent: email {len(outbox)}, chat {len(posts)}, SMS {len(texts)}"


def pretend(message: Message) -> None:
    """Take a message as a send does, and send it to nobody."""


def guarded(send: Send, stopped: Collection[str]) -> Send:
    """Stand in front of a send, and refuse every stopped address."""

    def send_or_refuse(message: Message) -> None:
        if message.to in stopped:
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
