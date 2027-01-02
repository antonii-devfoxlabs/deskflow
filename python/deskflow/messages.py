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


def opened(ticket: dict[str, Any]) -> Message:
    customer = ticket["customer"]
    return Message(
        to=customer["email"].text,
        subject=f"Ticket {ticket['id']}: {ticket['subject']}",
        body=f"Hello {customer['name']},"
        f" the {ticket['team']} team has your ticket.",
    )


def assigned(ticket: dict[str, Any], to: str) -> Message:
    """If it is urgent, the agent also reads who the customer is."""
    body = ticket["subject"]
    urgent = ticket["priority"] == "urgent"
    if urgent:
        customer = ticket["customer"]
        email = customer["email"].hidden()
        body += f"\nCustomer: {customer['name']}, {email}"
    subject = f"Ticket {ticket['id']} is yours"
    return Message(to, subject, body, urgent)


def taken(ticket: dict[str, Any], agent: str) -> Message:
    """The customer reads who works on the ticket."""
    customer = ticket["customer"]
    return Message(
        to=customer["email"].text,
        subject=f"Ticket {ticket['id']}: {ticket['subject']}",
        body=f"Hello {customer['name']}, {agent} works on it now.",
    )


def answered(ticket: dict[str, Any], text: str) -> Message:
    return Message(
        to=ticket["customer"]["email"].text,
        subject=f"Ticket {ticket['id']}: {ticket['subject']}",
        body=f"{text}\n\n{ticket['assignee']}",
    )


def wrote(ticket: dict[str, Any], text: str, to: str) -> Message:
    """An agent reads what the customer wrote back."""
    return Message(
        to=to,
        subject=f"Ticket {ticket['id']}: {ticket['customer']['name']} writes",
        body=text,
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


def refunded(ticket: dict[str, Any], euros: int) -> Message:
    """The customer reads how much money comes back."""
    customer = ticket["customer"]
    return Message(
        to=customer["email"].text,
        subject=f"Ticket {ticket['id']}: {ticket['subject']}",
        body=f"Hello {customer['name']}, you get {euros} euros back.",
    )


def asked(ticket: dict[str, Any], euros: int, asks: str, to: str) -> Message:
    """Somebody is asked for a yes to this much money."""
    return Message(
        to=to,
        subject=f"Ticket {ticket['id']}: {euros} euros back?",
        body=f"{ticket['subject']}\n{asks} asks for your yes.",
    )


def overdue(ticket: dict[str, Any], to: str) -> Message:
    """Somebody who can decide more reads that a ticket is late."""
    agent = ticket["assignee"] or "nobody yet"
    return Message(
        to=to,
        subject=f"Ticket {ticket['id']} is late",
        body=f"{ticket['subject']}\nAgent: {agent}",
    )
