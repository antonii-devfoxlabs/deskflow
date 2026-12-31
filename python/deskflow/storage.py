"""Where the tickets are kept: the file and its tables."""

import os
import sqlite3
from contextlib import closing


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
