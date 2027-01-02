"""Where the desk's data is kept: a SQLite database and its two tables."""

import sqlite3
from typing import Any

from deskflow.address import Email
from deskflow.customer import LazyCustomer
from deskflow.deadline import SlaDeadline
from deskflow.state import State, shape

# Every question about tickets starts here, so none sees a removed one.
# The table says agent_name, and a ticket says assignee.
TICKETS = """
    SELECT id, customer, subject, category, priority, team,
        agent_name AS assignee, company, state, reopened, opened, due
    FROM tickets WHERE removed = 0
"""


# An older file says where a ticket is with three flags. Two of them can be
# 1 at once, so the order decides. A ticket that came back and waits may be
# one that nobody answers. So it goes back to its agent, who can look.
FLAGS_TO_STATE = """
    BEGIN;
    ALTER TABLE tickets ADD COLUMN state TEXT NOT NULL DEFAULT 'open';
    UPDATE tickets SET state = CASE
        WHEN closed = 1 THEN 'closed'
        WHEN agent_name IS NULL THEN 'open'
        WHEN reopened = 1 THEN 'in progress'
        WHEN waiting = 1 THEN 'waiting'
        WHEN started = 1 THEN 'in progress'
        ELSE 'open'
    END;
    ALTER TABLE tickets DROP COLUMN started;
    ALTER TABLE tickets DROP COLUMN waiting;
    ALTER TABLE tickets DROP COLUMN closed;
    COMMIT;
"""

# An older file does not say whom a ticket on hold waits for. So such a
# ticket goes back to its agent, who knows the company.
ADD_COMPANY = """
    BEGIN;
    ALTER TABLE tickets ADD COLUMN company TEXT;
    UPDATE tickets SET state = 'in progress' WHERE state = 'on hold';
    COMMIT;
"""


def connect(path: str) -> sqlite3.Connection:
    database = sqlite3.connect(path, autocommit=True)
    database.row_factory = sqlite3.Row
    _upgrade(database)
    return database


def _upgrade(database: sqlite3.Connection) -> None:
    """Give an older file the columns of today; no ticket is lost."""
    rows = database.execute("SELECT name FROM pragma_table_info('tickets')")
    columns = [row["name"] for row in rows]
    if "assignee" in columns:
        database.execute(
            "ALTER TABLE tickets RENAME COLUMN assignee TO agent_name"
        )
    if columns and "reopened" not in columns:
        database.execute(
            "ALTER TABLE tickets"
            " ADD COLUMN reopened INTEGER NOT NULL DEFAULT 0"
        )
    if "started" in columns:
        database.executescript(FLAGS_TO_STATE)
    if columns and "company" not in columns:
        database.executescript(ADD_COMPANY)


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
            agent_name TEXT,
            company TEXT,
            state TEXT NOT NULL DEFAULT 'open',
            reopened INTEGER NOT NULL DEFAULT 0,
            removed INTEGER NOT NULL DEFAULT 0,
            opened INTEGER NOT NULL,
            due INTEGER NOT NULL
        );
        INSERT INTO customers (name, email, plan) VALUES
            ('Ada', 'ada@example.com', 'business'),
            ('Ben', 'ben@example.com', 'basic');
    """)


def _ticket(row: sqlite3.Row) -> dict[str, Any]:
    """A row of the table tickets, as the desk reads it."""
    ticket = dict(row)
    deadline = SlaDeadline(ticket.pop("opened"), ticket.pop("due"))
    state, company = State(ticket["state"]), ticket.pop("company")
    fields = shape(state, ticket["assignee"], company)
    return {**ticket, **fields, "deadline": deadline}


def _values(ticket: dict[str, Any]) -> dict[str, Any]:
    """A ticket of the desk, as the table keeps it."""
    customer = ticket["customer"]["id"]
    values = {"company": None, **ticket, "customer": customer}
    deadline = values.pop("deadline")
    return {**values, "opened": deadline.opened, "due": deadline.due}


def _customer(row: sqlite3.Row) -> dict[str, Any]:
    """A row of the table customers, as the desk reads it."""
    return {**row, "email": Email(row["email"])}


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
        customer = LazyCustomer(row["customer"], self._customer)
        return {**_ticket(row), "customer": customer}

    def _customer(self, number: int) -> dict[str, Any]:
        row = self._database.execute(
            "SELECT * FROM customers WHERE id = ?", (number,)
        ).fetchone()
        if row is None:
            raise LookupError(f"there is no customer {number}")
        return _customer(row)

    def active(self) -> list[dict[str, Any]]:
        rows = self._database.execute(
            f"{TICKETS} AND state <> 'closed' ORDER BY due"
        ).fetchall()
        return [_ticket(row) for row in rows]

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
                agent_name, company, state, reopened, opened, due)
            VALUES
                (:customer, :subject, :category, :priority, :team,
                :assignee, :company, :state, :reopened, :opened, :due)
            """,
            _values(draft),
        ).lastrowid
        assert number is not None
        return number

    def save(self, ticket: dict[str, Any]) -> None:
        self._database.execute(
            """
            UPDATE tickets SET
                customer = :customer, subject = :subject,
                category = :category, priority = :priority, team = :team,
                agent_name = :assignee, company = :company,
                state = :state, reopened = :reopened,
                opened = :opened, due = :due
            WHERE id = :id
            """,
            _values(ticket),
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
        return None if row is None else _customer(row)

    def add(self, name: str, email: Email) -> None:
        self._database.execute(
            "INSERT INTO customers (name, email, plan) VALUES (?, ?, 'basic')",
            (name, email.text),
        )
