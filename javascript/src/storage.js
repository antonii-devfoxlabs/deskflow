// Where the desk's data is kept: a SQLite database and its two tables.

import { DatabaseSync } from 'node:sqlite';

// Every question about tickets starts here, so none sees a removed one.
const TICKETS = `
  SELECT id, customer, subject, category, priority, team,
    assignee, started, waiting, closed, opened, due
  FROM tickets WHERE removed = 0
`;

export function connect(path) {
  return new DatabaseSync(path);
}

// Start again: two customers and no tickets.
export function reset(database) {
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
      removed INTEGER NOT NULL DEFAULT 0,
      opened INTEGER NOT NULL,
      due INTEGER NOT NULL
    );
    INSERT INTO customers (name, email, plan) VALUES
      ('Ada', 'ada@example.com', 'business'),
      ('Ben', 'ben@example.com', 'basic');
  `);
}

// One ticket with the customer who sent it, or undefined.
export function get(database, number) {
  const ticket = database.prepare(`${TICKETS} AND id = ?`).get(number);
  if (ticket === undefined) {
    return undefined;
  }
  const customer = database
    .prepare('SELECT * FROM customers WHERE id = ?')
    .get(ticket.customer);
  return { ...ticket, customer };
}

// The tickets the desk still works on, the most urgent first.
export function active(database) {
  return database.prepare(`${TICKETS} AND closed = 0 ORDER BY due`).all();
}

// Hide a ticket from every question; the database keeps it.
export function remove(database, number) {
  database.prepare('UPDATE tickets SET removed = 1 WHERE id = ?').run(number);
}

// The desk's tickets, kept in the table tickets.
export class SqliteTickets {
  #database;

  constructor(database) {
    this.#database = database;
  }

  get(number) {
    const row = this.#database.prepare(`${TICKETS} AND id = ?`).get(number);
    if (row === undefined) {
      return undefined;
    }
    const customer = this.#database
      .prepare('SELECT * FROM customers WHERE id = ?')
      .get(row.customer);
    return { ...row, customer };
  }

  active() {
    return this.#database
      .prepare(`${TICKETS} AND closed = 0 ORDER BY due`)
      .all();
  }

  add(drafts) {
    this.#database.exec('BEGIN');
    try {
      const numbers = drafts.map((draft) => this.#insert(draft));
      this.#database.exec('COMMIT');
      return numbers;
    } catch (error) {
      // The connection stays open, so the group has to be dropped.
      this.#database.exec('ROLLBACK');
      throw error;
    }
  }

  #insert(draft) {
    const { lastInsertRowid } = this.#database
      .prepare(
        `INSERT INTO tickets
          (customer, subject, category, priority, team,
          assignee, started, waiting, closed, opened, due)
          VALUES
          (:customer, :subject, :category, :priority, :team,
          :assignee, :started, :waiting, :closed, :opened, :due)`,
      )
      .run({ ...draft, customer: draft.customer.id });
    return Number(lastInsertRowid);
  }

  save(ticket) {
    this.#database
      .prepare(
        `UPDATE tickets SET
          customer = :customer, subject = :subject,
          category = :category, priority = :priority, team = :team,
          assignee = :assignee, started = :started,
          waiting = :waiting, closed = :closed,
          opened = :opened, due = :due
          WHERE id = :id`,
      )
      .run({ ...ticket, customer: ticket.customer.id });
  }

  remove(number) {
    this.#database
      .prepare('UPDATE tickets SET removed = 1 WHERE id = ?')
      .run(number);
  }
}

// The desk's customers, kept in the table customers.
export class SqliteCustomers {
  #database;

  constructor(database) {
    this.#database = database;
  }

  get(email) {
    return this.#database
      .prepare('SELECT * FROM customers WHERE email = ?')
      .get(email);
  }
}
