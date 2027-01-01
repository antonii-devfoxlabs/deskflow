"""Where the desk's data is kept: a SQLite database and its two tables."""

import sqlite3
from typing import Any

# Every question about tickets starts here, so none sees a removed one.
TICKETS = """
    SELECT id, customer, subject, category, priority, team,
        assignee, started, waiting, closed, opened, due
    FROM tickets WHERE removed = 0
"""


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


class SqliteTickets:
    """The desk's tickets, kept in the table tickets."""

    def __init__(self, database: sqlite3.Connection) -> None:
        self._database = database

    def get(self, number: int) -> dict[str, Any] | None:
        row = self._database.execute(
            f"{TICKETS} AND id = ?", (number,)
        ).fetchone()
        if row is None:
            return None
        customer = self._database.execute(
            "SELECT * FROM customers WHERE id = ?", (row["customer"],)
        ).fetchone()
        return {**row, "customer": dict(customer)}

    def active(self) -> list[dict[str, Any]]:
        rows = self._database.execute(
            f"{TICKETS} AND closed = 0 ORDER BY due"
        ).fetchall()
        return [dict(row) for row in rows]

    def add(self, drafts: list[dict[str, Any]]) -> list[int]:
        self._database.execute("BEGIN")
        try:
            numbers = [self._insert(draft) for draft in drafts]
            self._database.execute("COMMIT")
        except Exception:
            # The connection stays open, so the group has to be dropped.
            self._database.execute("ROLLBACK")
            raise
        return numbers

    def _insert(self, draft: dict[str, Any]) -> int:
        number = self._database.execute(
            """
            INSERT INTO tickets
                (customer, subject, category, priority, team,
                assignee, started, waiting, closed, opened, due)
            VALUES
                (:customer, :subject, :category, :priority, :team,
                :assignee, :started, :waiting, :closed, :opened, :due)
            """,
            {**draft, "customer": draft["customer"]["id"]},
        ).lastrowid
        assert number is not None
        return number

    def save(self, ticket: dict[str, Any]) -> None:
        self._database.execute(
            """
            UPDATE tickets SET
                customer = :customer, subject = :subject,
                category = :category, priority = :priority, team = :team,
                assignee = :assignee, started = :started,
                waiting = :waiting, closed = :closed,
                opened = :opened, due = :due
            WHERE id = :id
            """,
            {**ticket, "customer": ticket["customer"]["id"]},
        )

    def remove(self, number: int) -> None:
        self._database.execute(
            "UPDATE tickets SET removed = 1 WHERE id = ?", (number,)
        )


class SqliteCustomers:
    """The desk's customers, kept in the table customers."""

    def __init__(self, database: sqlite3.Connection) -> None:
        self._database = database

    def get(self, email: str) -> dict[str, Any] | None:
        row = self._database.execute(
            "SELECT * FROM customers WHERE email = ?", (email,)
        ).fetchone()
        return None if row is None else dict(row)
