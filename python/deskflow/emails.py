"""The emails the desk sends, word for word."""

from typing import Any

from deskflow.vendor.mailer import Mailer

DESK_EMAIL = "desk@example.com"
LAST_LINE = "Deskflow Ltd, 5 Mill Road, Leeds"


def _send(to: str, subject: str, body: str) -> None:
    mailer = Mailer("deskflow")
    mailer.send(
        sender=DESK_EMAIL,
        to=to,
        subject=subject,
        body=f"{body}\n\n{LAST_LINE}",
    )


def opened(ticket: dict[str, Any]) -> None:
    customer = ticket["customer"]
    _send(
        to=customer["email"],
        subject=f"Ticket {ticket['id']}: {ticket['subject']}",
        body=f"Hello {customer['name']},"
        f" the {ticket['team']} team has your ticket.",
    )


def assigned(ticket: dict[str, Any], to: str) -> None:
    _send(
        to=to,
        subject=f"Ticket {ticket['id']} is yours",
        body=ticket["subject"],
    )


def answered(ticket: dict[str, Any], text: str) -> None:
    _send(
        to=ticket["customer"]["email"],
        subject=f"Ticket {ticket['id']}: {ticket['subject']}",
        body=f"{text}\n\n{ticket['assignee']}",
    )


def closed(ticket: dict[str, Any], to: str) -> None:
    _send(
        to=to,
        subject=f"Ticket {ticket['id']} is closed",
        body=ticket["subject"],
    )
