// Where the desk's data is kept: a SQLite database and its two tables.

import { DatabaseSync } from 'node:sqlite';

import { Email } from './address.js';
import { LazyCustomer } from './customer.js';
import { SlaDeadline } from './deadline.js';

// Every question about tickets starts here, so none sees a removed one.
// The table says agent_name, and a ticket says assignee.
const TICKETS = `
  SELECT id, customer, subject, category, priority, team,
    agent_name AS assignee, started, waiting, closed, reopened,
    opened, due
  FROM tickets WHERE removed = 0
`;

export function connect(path) {
  const database = new DatabaseSync(path);
  upgrade(database);
  return database;
}

// Give an older file the columns of today; no ticket is lost.
function upgrade(database) {
  const columns = database
    .prepare("SELECT name FROM pragma_table_info('tickets')")
    .all()
    .map((row) => row.name);
  if (columns.includes('assignee')) {
    database.exec('ALTER TABLE tickets RENAME COLUMN assignee TO agent_name');
  }
  if (columns.length > 0 && !columns.includes('reopened')) {
    database.exec(
      'ALTER TABLE tickets ADD COLUMN reopened INTEGER NOT NULL DEFAULT 0',
    );
  }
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
      agent_name TEXT,
      started INTEGER NOT NULL DEFAULT 0,
      waiting INTEGER NOT NULL DEFAULT 0,
      closed INTEGER NOT NULL DEFAULT 0,
      reopened INTEGER NOT NULL DEFAULT 0,
      removed INTEGER NOT NULL DEFAULT 0,
      opened INTEGER NOT NULL,
      due INTEGER NOT NULL
    );
    INSERT INTO customers (name, email, plan) VALUES
      ('Ada', 'ada@example.com', 'business'),
      ('Ben', 'ben@example.com', 'basic');
  `);
}

// A row of the table tickets, as the desk reads it.
function ticket(row) {
  const { opened, due, ...rest } = row;
  return { ...rest, deadline: new SlaDeadline(opened, due) };
}

// A ticket of the desk, as the table keeps it.
function values(ticket) {
  const { deadline, customer, ...rest } = ticket;
  const { opened, due } = deadline;
  return { ...rest, customer: customer.id, opened, due };
}

// A row of the table customers, as the desk reads it.
function customer(row) {
  return { ...row, email: new Email(row.email) };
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
    const load = (number) => this.#customer(number);
    const customer = new LazyCustomer(row.customer, load);
    return { ...ticket(row), customer };
  }

  #customer(number) {
    const row = this.#database
      .prepare('SELECT * FROM customers WHERE id = ?')
      .get(number);
    if (row === undefined) {
      throw new Error(`there is no customer ${number}`);
    }
    return customer(row);
  }

  active() {
    return this.#database
      .prepare(`${TICKETS} AND closed = 0 ORDER BY due`)
      .all()
      .map(ticket);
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
          agent_name, started, waiting, closed, reopened,
          opened, due)
          VALUES
          (:customer, :subject, :category, :priority, :team,
          :assignee, :started, :waiting, :closed, :reopened,
          :opened, :due)`,
      )
      .run(values(draft));
    return Number(lastInsertRowid);
  }

  save(ticket) {
    this.#database
      .prepare(
        `UPDATE tickets SET
          customer = :customer, subject = :subject,
          category = :category, priority = :priority, team = :team,
          agent_name = :assignee, started = :started,
          waiting = :waiting, closed = :closed,
          reopened = :reopened,
          opened = :opened, due = :due
          WHERE id = :id`,
      )
      .run(values(ticket));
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
    const row = this.#database
      .prepare('SELECT * FROM customers WHERE email = ?')
      .get(email);
    return row && customer(row);
  }

  add(name, email) {
    this.#database
      .prepare(
        "INSERT INTO customers (name, email, plan) VALUES (?, ?, 'basic')",
      )
      .run(name, email.text);
  }
}
