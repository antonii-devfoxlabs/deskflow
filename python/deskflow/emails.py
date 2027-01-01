"""The emails the desk sends, word for word."""

from dataclasses import dataclass
from typing import Any

LAST_LINE = "Deskflow Ltd, 5 Mill Road, Leeds"


@dataclass(frozen=True)
class Message:
    """One email, in the desk's own words."""

    to: str
    subject: str
    body: str


def _message(to: str, subject: str, body: str) -> Message:
    return Message(to, subject, f"{body}\n\n{LAST_LINE}")


def opened(ticket: dict[str, Any]) -> Message:
    customer = ticket["customer"]
    return _message(
        to=customer["email"],
        subject=f"Ticket {ticket['id']}: {ticket['subject']}",
        body=f"Hello {customer['name']},"
        f" the {ticket['team']} team has your ticket.",
    )


def assigned(ticket: dict[str, Any], to: str) -> Message:
    """If it is urgent, the agent also reads who the customer is."""
    body = ticket["subject"]
    customer = ticket["customer"]
    # In a brief ticket, the customer is only a number.
    if ticket["priority"] == "urgent" and isinstance(customer, dict):
        body += f"\nCustomer: {customer['name']}, {customer['email']}"
    return _message(
        to=to, subject=f"Ticket {ticket['id']} is yours", body=body
    )


def answered(ticket: dict[str, Any], text: str) -> Message:
    return _message(
        to=ticket["customer"]["email"],
        subject=f"Ticket {ticket['id']}: {ticket['subject']}",
        body=f"{text}\n\n{ticket['assignee']}",
    )


def closed(ticket: dict[str, Any], to: str) -> Message:
    return _message(
        to=to,
        subject=f"Ticket {ticket['id']} is closed",
        body=ticket["subject"],
    )


def reminded(tickets: list[tuple[dict[str, Any], str]], to: str) -> Message:
    """An agent's open tickets, each one with its status."""
    lines = [
        f"Ticket {ticket['id']}: {ticket['subject']}, {status}"
        for ticket, status in tickets
    ]
    return _message(to=to, subject="Your open tickets", body="\n".join(lines))
