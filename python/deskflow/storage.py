"""Where the tickets are kept: the file, its tables, and how to read them."""

import sqlite3
from typing import Any

# Every question about tickets starts here, so none sees a removed one.
TICKETS = "SELECT * FROM tickets WHERE removed = 0"


def connect(path: str) -> sqlite3.Connection:
    database = sqlite3.connect(path, autocommit=True)
    database.row_factory = sqlite3.Row
    return database


def reset(database: sqlite3.Connection) -> None:
    """Start again: two customers and no tickets."""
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
            removed INTEGER NOT NULL DEFAULT 0,
            opened INTEGER NOT NULL,
            due INTEGER NOT NULL
        );
        INSERT INTO customers (name, email, plan) VALUES
            ('Ada', 'ada@example.com', 'business'),
            ('Ben', 'ben@example.com', 'basic');
    """)


def get(database: sqlite3.Connection, number: int) -> dict[str, Any] | None:
    """One ticket with the customer who sent it, or None."""
    ticket = database.execute(f"{TICKETS} AND id = ?", (number,)).fetchone()
    if ticket is None:
        return None
    customer = database.execute(
        "SELECT * FROM customers WHERE id = ?", (ticket["customer"],)
    ).fetchone()
    return {**ticket, "customer": dict(customer)}


def active(database: sqlite3.Connection) -> list[dict[str, Any]]:
    """The tickets the desk still works on, the most urgent first."""
    tickets = database.execute(
        f"{TICKETS} AND closed = 0 ORDER BY due"
    ).fetchall()
    return [dict(ticket) for ticket in tickets]


def remove(database: sqlite3.Connection, number: int) -> None:
    """Hide a ticket from every question; the database keeps it."""
    database.execute("UPDATE tickets SET removed = 1 WHERE id = ?", (number,))
