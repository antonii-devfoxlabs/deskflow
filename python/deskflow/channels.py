"""The channels: each one hands a message to its own provider."""

import textwrap

from deskflow.desk import NotSent, Send
from deskflow.messages import Message
from deskflow.vendor.chat import Chat, Unknown
from deskflow.vendor.mailer import Mailer, Refused
from deskflow.vendor.push import Dropped, Push
from deskflow.vendor.sms import LIMIT, Rejected, Sms

DESK_EMAIL = "desk@example.com"
LAST_LINE = "Deskflow Ltd, 5 Mill Road, Leeds"


def email(mailer: Mailer) -> Send:
    """An email has a subject, and ends with the company's address."""

    def deliver(message: Message) -> None:
        subject = message.subject
        if message.urgent:
            subject = f"URGENT: {subject}"
        try:
            mailer.send(
                sender=DESK_EMAIL,
                to=[message.to],
                subject=subject,
                text=f"{message.body}\n\n{LAST_LINE}",
            )
        except Refused as error:
            raise NotSent(str(error)) from error

    return deliver


def chat(provider: Chat) -> Send:
    """A post has no subject, so its first line is bold."""

    def deliver(message: Message) -> None:
        text = f"*{message.subject}*\n{message.body}"
        try:
            provider.post(message.to, text)
        except Unknown as error:
            raise NotSent(str(error)) from error

    return deliver


def sms(provider: Sms) -> Send:
    """A long text goes out in parts, and no word is lost."""

    def deliver(message: Message) -> None:
        words = f"Deskflow: {message.subject}. {message.body}"
        try:
            for part in textwrap.wrap(
                words,
                LIMIT,
                replace_whitespace=False,
                break_on_hyphens=False,
            ):
                provider.text(message.to, part)
        except Rejected as error:
            raise NotSent(str(error)) from error

    return deliver


def push(provider: Push) -> Send:
    """An alert pops up on the phone, and it can make a sound."""

    def deliver(message: Message) -> None:
        sound = "critical" if message.urgent else "none"
        try:
            provider.alert(message.to, message.subject, message.body, sound)
        except Dropped as error:
            raise NotSent(str(error)) from error

    return deliver
