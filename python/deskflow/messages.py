"""The messages the desk sends, word for word, one class for each channel."""

from collections.abc import Callable
from dataclasses import dataclass
from typing import Any

from deskflow import contacts

LAST_LINE = "Deskflow Ltd, 5 Mill Road, Leeds"


@dataclass(frozen=True)
class Message:
    """One message, ready for its channel."""

    to: str
    subject: str
    body: str
    channel: str = "email"


class OpenedEmail(Message):
    def __init__(self, ticket: dict[str, Any], to: str) -> None:
        subject = f"Ticket {ticket['id']}: {ticket['subject']}"
        name = ticket["customer"]["name"]
        body = f"Hello {name}, the {ticket['team']} team has your ticket."
        super().__init__(to, subject, f"{body}\n\n{LAST_LINE}")


class OpenedChat(Message):
    def __init__(self, ticket: dict[str, Any], to: str) -> None:
        subject = f"Ticket {ticket['id']}: {ticket['subject']}"
        name = ticket["customer"]["name"]
        body = f"Hello {name}, the {ticket['team']} team has your ticket."
        super().__init__(to, subject, f"*{subject}*\n{body}", "chat")


class OpenedSms(Message):
    def __init__(self, ticket: dict[str, Any], to: str) -> None:
        subject = f"Ticket {ticket['id']}: {ticket['subject']}"
        name = ticket["customer"]["name"]
        body = f"Hello {name}, the {ticket['team']} team has your ticket."
        words = f"{subject}. {body}"[:160]
        super().__init__(to, subject, words, "sms")


class AssignedEmail(Message):
    def __init__(self, ticket: dict[str, Any], to: str) -> None:
        subject = f"Ticket {ticket['id']} is yours"
        body = ticket["subject"]
        if ticket["priority"] == "urgent":
            customer = ticket["customer"]
            body += f"\nCustomer: {customer['name']}, {customer['email']}"
        super().__init__(to, subject, f"{body}\n\n{LAST_LINE}")


class AssignedChat(Message):
    def __init__(self, ticket: dict[str, Any], to: str) -> None:
        subject = f"Ticket {ticket['id']} is yours"
        body = ticket["subject"]
        if ticket["priority"] == "urgent":
            customer = ticket["customer"]
            body += f"\nCustomer: {customer['name']}, {customer['email']}"
        super().__init__(to, subject, f"*{subject}*\n{body}", "chat")


class AssignedSms(Message):
    def __init__(self, ticket: dict[str, Any], to: str) -> None:
        subject = f"Ticket {ticket['id']} is yours"
        body = ticket["subject"]
        if ticket["priority"] == "urgent":
            customer = ticket["customer"]
            body += f"\nCustomer: {customer['name']}, {customer['email']}"
        words = f"{subject}. {body}"[:160]
        super().__init__(to, subject, words, "sms")


class AnsweredEmail(Message):
    def __init__(self, ticket: dict[str, Any], to: str, text: str) -> None:
        subject = f"Ticket {ticket['id']}: {ticket['subject']}"
        body = f"{text}\n\n{ticket['assignee']}"
        super().__init__(to, subject, f"{body}\n\n{LAST_LINE}")


class AnsweredChat(Message):
    def __init__(self, ticket: dict[str, Any], to: str, text: str) -> None:
        subject = f"Ticket {ticket['id']}: {ticket['subject']}"
        body = f"{text}\n\n{ticket['assignee']}"
        super().__init__(to, subject, f"*{subject}*\n{body}", "chat")


class AnsweredSms(Message):
    def __init__(self, ticket: dict[str, Any], to: str, text: str) -> None:
        subject = f"Ticket {ticket['id']}: {ticket['subject']}"
        body = f"{text}\n\n{ticket['assignee']}"
        words = f"{subject}. {body}"
        super().__init__(to, subject, words, "sms")


class ClosedEmail(Message):
    def __init__(self, ticket: dict[str, Any], to: str) -> None:
        subject = f"Ticket {ticket['id']} is closed"
        body = ticket["subject"]
        super().__init__(to, subject, f"{body}\n\n{LAST_LINE}")


class ClosedChat(Message):
    def __init__(self, ticket: dict[str, Any], to: str) -> None:
        subject = f"Ticket {ticket['id']} is closed"
        body = ticket["subject"]
        super().__init__(to, subject, f"*{subject}*\n{body}", "chat")


class ClosedSms(Message):
    def __init__(self, ticket: dict[str, Any], to: str) -> None:
        subject = f"Ticket {ticket['id']} is closed"
        body = ticket["subject"]
        words = f"{subject}. {body}"[:160]
        super().__init__(to, subject, words, "sms")


class RemindedEmail(Message):
    def __init__(
        self, tickets: list[tuple[dict[str, Any], str]], to: str
    ) -> None:
        subject = "Your open tickets"
        body = "\n".join(
            f"Ticket {ticket['id']}: {ticket['subject']}, {status}"
            for ticket, status in tickets
        )
        super().__init__(to, subject, f"{body}\n\n{LAST_LINE}")


class RemindedChat(Message):
    def __init__(
        self, tickets: list[tuple[dict[str, Any], str]], to: str
    ) -> None:
        subject = "Your open tickets"
        body = "\n".join(
            f"Ticket {ticket['id']}: {ticket['subject']}, {status}"
            for ticket, status in tickets
        )
        super().__init__(to, subject, f"*{subject}*\n{body}", "chat")


class RemindedSms(Message):
    def __init__(
        self, tickets: list[tuple[dict[str, Any], str]], to: str
    ) -> None:
        subject = "Your open tickets"
        body = "\n".join(
            f"Ticket {ticket['id']}: {ticket['subject']}, {status}"
            for ticket, status in tickets
        )
        words = f"{subject}. {body}"[:160]
        super().__init__(to, subject, words, "sms")


def opened(ticket: dict[str, Any]) -> Message:
    contact = contacts.find(ticket["customer"]["email"])
    kinds: dict[str, Callable[..., Message]] = {
        "email": OpenedEmail,
        "chat": OpenedChat,
        "sms": OpenedSms,
    }
    return kinds[contact.channel](ticket, contact.to)


def assigned(ticket: dict[str, Any], to: str) -> Message:
    """If it is urgent, the agent also reads who the customer is."""
    contact = contacts.find(to)
    kinds: dict[str, Callable[..., Message]] = {
        "email": AssignedEmail,
        "chat": AssignedChat,
        "sms": AssignedSms,
    }
    return kinds[contact.channel](ticket, contact.to)


def answered(ticket: dict[str, Any], text: str) -> Message:
    contact = contacts.find(ticket["customer"]["email"])
    kinds: dict[str, Callable[..., Message]] = {
        "email": AnsweredEmail,
        "chat": AnsweredChat,
        "sms": AnsweredSms,
    }
    return kinds[contact.channel](ticket, contact.to, text)


def closed(ticket: dict[str, Any], to: str) -> Message:
    contact = contacts.find(to)
    kinds: dict[str, Callable[..., Message]] = {
        "email": ClosedEmail,
        "chat": ClosedChat,
        "sms": ClosedSms,
    }
    return kinds[contact.channel](ticket, contact.to)


def reminded(tickets: list[tuple[dict[str, Any], str]], to: str) -> Message:
    """An agent's open tickets, each one with its status."""
    contact = contacts.find(to)
    kinds: dict[str, Callable[..., Message]] = {
        "email": RemindedEmail,
        "chat": RemindedChat,
        "sms": RemindedSms,
    }
    return kinds[contact.channel](tickets, contact.to)
