"""The messages the desk sends, word for word."""

from dataclasses import dataclass
from typing import Any


@dataclass(frozen=True)
class Message:
    """One message, in the desk's own words, for any channel."""

    to: str
    subject: str
    body: str
    urgent: bool = False
    # What a phone plays: "none", or "critical" if it is urgent.
    sound: str = "none"


def opened(ticket: dict[str, Any]) -> Message:
    customer = ticket["customer"]
    return Message(
        to=customer["email"],
        subject=f"Ticket {ticket['id']}: {ticket['subject']}",
        body=f"Hello {customer['name']},"
        f" the {ticket['team']} team has your ticket.",
    )


def assigned(ticket: dict[str, Any], to: str) -> Message:
    """If it is urgent, the agent also reads who the customer is."""
    body = ticket["subject"]
    sound = "none"
    urgent = ticket["priority"] == "urgent"
    if urgent:
        customer = ticket["customer"]
        body += f"\nCustomer: {customer['name']}, {customer['email']}"
        sound = "critical"
    subject = f"Ticket {ticket['id']} is yours"
    return Message(to, subject, body, urgent, sound)


def answered(ticket: dict[str, Any], text: str) -> Message:
    return Message(
        to=ticket["customer"]["email"],
        subject=f"Ticket {ticket['id']}: {ticket['subject']}",
        body=f"{text}\n\n{ticket['assignee']}",
    )


def closed(ticket: dict[str, Any], to: str) -> Message:
    return Message(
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
    return Message(to=to, subject="Your open tickets", body="\n".join(lines))
