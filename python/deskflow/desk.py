"""The support desk: a ticket, from the first email to the last."""

import os
import sqlite3
import time
from contextlib import closing
from typing import Any

from deskflow.vendor.mailer import Mailer

DESK_EMAIL = "desk@example.com"
AGENTS = {"Grace": "grace@example.com", "Omar": "omar@example.com"}

# Each team's categories, and the sub-categories under each of them.
TEAMS = {
    "Billing": {
        "payments": ["refund", "receipt"],
        "plans": ["upgrade", "cancel"],
    },
    "Technical": {
        "account": ["login", "password"],
        "app": ["crash", "slow"],
    },
}


class DeskError(Exception):
    """The desk cannot do what it was asked."""


def connect() -> sqlite3.Connection:
    path = os.environ.get("DESKFLOW_DB", "deskflow.db")
    database = sqlite3.connect(path, autocommit=True)
    database.row_factory = sqlite3.Row
    return database


def reset() -> None:
    """Start again: two customers and no tickets."""
    with closing(connect()) as database:
        database.executescript("""
            DROP TABLE IF EXISTS tickets;
            DROP TABLE IF EXISTS customers;
            CREATE TABLE customers (
                id INTEGER PRIMARY KEY,
                name TEXT NOT NULL,
                email TEXT NOT NULL UNIQUE,
                plan TEXT NOT NULL
            );
            CREATE TABLE tickets (
                id INTEGER PRIMARY KEY,
                customer INTEGER NOT NULL REFERENCES customers (id),
                subject TEXT NOT NULL,
                category TEXT NOT NULL,
                priority TEXT NOT NULL,
                team TEXT NOT NULL,
                assignee TEXT,
                started INTEGER NOT NULL DEFAULT 0,
                waiting INTEGER NOT NULL DEFAULT 0,
                closed INTEGER NOT NULL DEFAULT 0,
                opened INTEGER NOT NULL,
                due INTEGER NOT NULL
            );
            INSERT INTO customers (name, email, plan) VALUES
                ('Ada', 'ada@example.com', 'business'),
                ('Ben', 'ben@example.com', 'basic');
        """)


def route(category: str, priority: str) -> str:
    """The team that takes a new ticket."""
    if priority == "urgent":
        return "On call"
    for team, categories in TEAMS.items():
        for name, subcategories in categories.items():
            if category == name:
                return team
            for subcategory in subcategories:
                if category == subcategory:
                    return team
    return "General"


def hours(priority: str, plan: str) -> int:
    """How many hours the desk has to answer."""
    if priority == "urgent":
        answer_in = 2
    elif priority == "high":
        answer_in = 8
    elif priority == "normal":
        answer_in = 24
    else:
        answer_in = 72
    if plan == "business":
        answer_in //= 2
    return answer_in


def submit(email: str, subject: str, category: str, priority: str) -> int:
    """Open a ticket for a customer, and return its number."""
    with closing(connect()) as database:
        customer = database.execute(
            "SELECT * FROM customers WHERE email = ?", (email,)
        ).fetchone()
        if customer is None:
            raise DeskError(f"no customer has the address {email}")
        team = route(category, priority)
        opened = int(time.time())
        due = opened + hours(priority, customer["plan"]) * 3_600
        number = database.execute(
            "INSERT INTO tickets (customer, subject, category, priority,"
            " team, opened, due) VALUES (?, ?, ?, ?, ?, ?, ?)",
            (customer["id"], subject, category, priority, team, opened, due),
        ).lastrowid
    assert number is not None
    mailer = Mailer("deskflow")
    mailer.send(
        sender=DESK_EMAIL,
        to=email,
        subject=f"Ticket {number}: {subject}",
        body=f"Hello {customer['name']}, the {team} team has your ticket.",
    )
    return number


def find(number: int) -> dict[str, Any]:
    """A ticket, with the customer who sent it."""
    with closing(connect()) as database:
        ticket = database.execute(
            "SELECT * FROM tickets WHERE id = ?", (number,)
        ).fetchone()
        if ticket is None:
            raise DeskError(f"there is no ticket {number}")
        customer = database.execute(
            "SELECT * FROM customers WHERE id = ?", (ticket["customer"],)
        ).fetchone()
    return {**ticket, "customer": dict(customer)}


def assign(number: int, agent: str) -> None:
    """Give a ticket to an agent, who starts work on it."""
    if agent not in AGENTS:
        raise DeskError(f"no agent is called {agent}")
    ticket = find(number)
    with closing(connect()) as database:
        database.execute(
            "UPDATE tickets SET assignee = ?, started = 1 WHERE id = ?",
            (agent, number),
        )
    mailer = Mailer("deskflow")
    mailer.send(
        sender=DESK_EMAIL,
        to=AGENTS[agent],
        subject=f"Ticket {number} is yours",
        body=ticket["subject"],
    )


def reply(number: int, text: str) -> None:
    """Send the agent's answer; the desk now waits for the customer."""
    ticket = find(number)
    if ticket["assignee"] is None:
        raise DeskError(f"nobody has ticket {number} yet")
    with closing(connect()) as database:
        database.execute(
            "UPDATE tickets SET waiting = 1 WHERE id = ?", (number,)
        )
    mailer = Mailer("deskflow")
    mailer.send(
        sender=DESK_EMAIL,
        to=ticket["customer"]["email"],
        subject=f"Ticket {number}: {ticket['subject']}",
        body=f"{text}\n\n{ticket['assignee']}",
    )


def close(number: int) -> None:
    """Close a ticket, and tell everyone who worked on it."""
    ticket = find(number)
    with closing(connect()) as database:
        database.execute(
            "UPDATE tickets SET closed = 1 WHERE id = ?", (number,)
        )
    mailer = Mailer("deskflow")
    recipients = [ticket["customer"]["email"]]
    if ticket["assignee"] is not None:
        recipients.append(AGENTS[ticket["assignee"]])
    for recipient in recipients:
        mailer.send(
            sender=DESK_EMAIL,
            to=recipient,
            subject=f"Ticket {number} is closed",
            body=ticket["subject"],
        )


def status(ticket: dict[str, Any]) -> str:
    if ticket["closed"]:
        return "closed"
    if ticket["waiting"]:
        return "waiting for the customer"
    if ticket["started"]:
        return "in progress"
    return "open"


def page(number: int) -> str:
    """What an agent sees when they open a ticket."""
    ticket = find(number)
    assignee = ticket["assignee"]
    answer_in = (ticket["due"] - ticket["opened"]) // 3_600
    return "\n".join(
        [
            f"Ticket {number}: {ticket['subject']}",
            f"  customer  {ticket['customer']['name']}",
            f"  team      {ticket['team']}",
            f"  agent     {'nobody yet' if assignee is None else assignee}",
            f"  answer    within {answer_in} hours",
            f"  status    {status(ticket)}",
        ]
    )


def report() -> str:
    """The support manager's list: open and late tickets, by team."""
    now = int(time.time())
    with closing(connect()) as database:
        teams = database.execute(
            "SELECT team, COUNT(*) AS open,"
            " SUM(waiting = 0 AND due < ?) AS late"
            " FROM tickets WHERE closed = 0 GROUP BY team ORDER BY team",
            (now,),
        ).fetchall()
    lines = ["Open tickets"]
    for row in teams:
        lines.append(f"  {row['team']}: {row['open']}, late {row['late']}")
    return "\n".join(lines)
