// Where the tickets are kept: the file, its tables, and how to read them.

import { DatabaseSync } from 'node:sqlite';

import type { Customer, Ticket, TicketRow } from './ticket.ts';

export function connect(path: string): DatabaseSync {
  return new DatabaseSync(path);
}

// Start again: two customers and no tickets.
export function reset(database: DatabaseSync): void {
  database.exec(`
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
  `);
}

// One ticket with the customer who sent it, or undefined.
export function get(
  database: DatabaseSync,
  number: number,
): Ticket | undefined {
  const ticket = database
    .prepare('SELECT * FROM tickets WHERE id = ?')
    .get(number) as TicketRow | undefined;
  if (ticket === undefined) {
    return undefined;
  }
  const customer = database
    .prepare('SELECT * FROM customers WHERE id = ?')
    .get(ticket.customer) as Customer;
  return { ...ticket, customer };
}

// The tickets the desk still works on, the most urgent first.
export function active(database: DatabaseSync): TicketRow[] {
  return database
    .prepare('SELECT * FROM tickets WHERE closed = 0 ORDER BY due')
    .all() as TicketRow[];
}
