// The support desk: a ticket, from the first email to the last.

import { DatabaseSync } from 'node:sqlite';

import { Mailer } from './vendor/mailer.ts';

const DESK_EMAIL = 'desk@example.com';
const AGENTS = new Map([
  ['Grace', 'grace@example.com'],
  ['Omar', 'omar@example.com'],
]);

// Each team's categories, and the sub-categories under each of them.
const TEAMS: Record<string, Record<string, string[]>> = {
  Billing: {
    payments: ['refund', 'receipt'],
    plans: ['upgrade', 'cancel'],
  },
  Technical: {
    account: ['login', 'password'],
    app: ['crash', 'slow'],
  },
};

export type Customer = {
  id: number;
  name: string;
  email: string;
  plan: string;
};

type TicketRow = {
  id: number;
  customer: number;
  subject: string;
  category: string;
  priority: string;
  team: string;
  assignee: string | null;
  started: number;
  waiting: number;
  closed: number;
  opened: number;
  due: number;
};

export type Ticket = Omit<TicketRow, 'customer'> & { customer: Customer };

// The desk cannot do what it was asked.
export class DeskError extends Error {
  override name = 'DeskError';
}

export function connect(): DatabaseSync {
  return new DatabaseSync(process.env['DESKFLOW_DB'] ?? 'deskflow.db');
}

// Start again: two customers and no tickets.
export function reset(): void {
  using database = connect();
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

// The team that takes a new ticket.
export function route(category: string, priority: string): string {
  if (priority === 'urgent') {
    return 'On call';
  }
  for (const [team, categories] of Object.entries(TEAMS)) {
    for (const [name, subcategories] of Object.entries(categories)) {
      if (category === name) {
        return team;
      }
      for (const subcategory of subcategories) {
        if (category === subcategory) {
          return team;
        }
      }
    }
  }
  return 'General';
}

// How many hours the desk has to answer.
export function hours(priority: string, plan: string): number {
  let answerIn: number;
  if (priority === 'urgent') {
    answerIn = 2;
  } else if (priority === 'high') {
    answerIn = 8;
  } else if (priority === 'normal') {
    answerIn = 24;
  } else {
    answerIn = 72;
  }
  if (plan === 'business') {
    answerIn /= 2;
  }
  return answerIn;
}

// Open a ticket for a customer, and return its number.
export function submit(
  email: string,
  subject: string,
  category: string,
  priority: string,
): number {
  using database = connect();
  const customer = database
    .prepare('SELECT * FROM customers WHERE email = ?')
    .get(email) as Customer | undefined;
  if (customer === undefined) {
    throw new DeskError(`no customer has the address ${email}`);
  }
  const team = route(category, priority);
  const opened = Math.floor(Date.now() / 1_000);
  const due = opened + hours(priority, customer.plan) * 3_600;
  const { lastInsertRowid } = database
    .prepare(
      `INSERT INTO tickets
        (customer, subject, category, priority, team, opened, due)
        VALUES (?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(customer.id, subject, category, priority, team, opened, due);
  const number = Number(lastInsertRowid);
  const mailer = new Mailer('deskflow');
  mailer.send({
    from: DESK_EMAIL,
    to: email,
    subject: `Ticket ${number}: ${subject}`,
    body: `Hello ${customer.name}, the ${team} team has your ticket.`,
  });
  return number;
}

// A ticket, with the customer who sent it.
export function find(number: number): Ticket {
  using database = connect();
  const ticket = database
    .prepare('SELECT * FROM tickets WHERE id = ?')
    .get(number) as TicketRow | undefined;
  if (ticket === undefined) {
    throw new DeskError(`there is no ticket ${number}`);
  }
  const customer = database
    .prepare('SELECT * FROM customers WHERE id = ?')
    .get(ticket.customer) as Customer;
  return { ...ticket, customer };
}

// Give a ticket to an agent, who starts work on it.
export function assign(number: number, agent: string): void {
  const address = AGENTS.get(agent);
  if (address === undefined) {
    throw new DeskError(`no agent is called ${agent}`);
  }
  const ticket = find(number);
  using database = connect();
  database
    .prepare('UPDATE tickets SET assignee = ?, started = 1 WHERE id = ?')
    .run(agent, number);
  const mailer = new Mailer('deskflow');
  mailer.send({
    from: DESK_EMAIL,
    to: address,
    subject: `Ticket ${number} is yours`,
    body: ticket.subject,
  });
}

// Send the agent's answer; the desk now waits for the customer.
export function reply(number: number, text: string): void {
  const ticket = find(number);
  if (ticket.assignee === null) {
    throw new DeskError(`nobody has ticket ${number} yet`);
  }
  using database = connect();
  database.prepare('UPDATE tickets SET waiting = 1 WHERE id = ?').run(number);
  const mailer = new Mailer('deskflow');
  mailer.send({
    from: DESK_EMAIL,
    to: ticket.customer.email,
    subject: `Ticket ${number}: ${ticket.subject}`,
    body: `${text}\n\n${ticket.assignee}`,
  });
}

// Close a ticket, and tell everyone who worked on it.
export function close(number: number): void {
  const ticket = find(number);
  using database = connect();
  database.prepare('UPDATE tickets SET closed = 1 WHERE id = ?').run(number);
  const mailer = new Mailer('deskflow');
  const recipients = [ticket.customer.email];
  if (ticket.assignee !== null) {
    recipients.push(AGENTS.get(ticket.assignee)!);
  }
  for (const recipient of recipients) {
    mailer.send({
      from: DESK_EMAIL,
      to: recipient,
      subject: `Ticket ${number} is closed`,
      body: ticket.subject,
    });
  }
}

export function status(ticket: Ticket): string {
  if (ticket.closed) {
    return 'closed';
  }
  if (ticket.waiting) {
    return 'waiting for the customer';
  }
  if (ticket.started) {
    return 'in progress';
  }
  return 'open';
}

// What an agent sees when they open a ticket.
export function page(number: number): string {
  const ticket = find(number);
  const assignee = ticket.assignee;
  const answerIn = (ticket.due - ticket.opened) / 3_600;
  return [
    `Ticket ${number}: ${ticket.subject}`,
    `  customer  ${ticket.customer.name}`,
    `  team      ${ticket.team}`,
    `  agent     ${assignee === null ? 'nobody yet' : assignee}`,
    `  answer    within ${answerIn} hours`,
    `  status    ${status(ticket)}`,
  ].join('\n');
}

// The support manager's list: open and late tickets, by team.
export function report(): string {
  const now = Math.floor(Date.now() / 1_000);
  using database = connect();
  const teams = database
    .prepare(
      `SELECT team, COUNT(*) AS open,
        SUM(waiting = 0 AND due < ?) AS late
        FROM tickets WHERE closed = 0 GROUP BY team ORDER BY team`,
    )
    .all(now) as { team: string; open: number; late: number }[];
  const lines = ['Open tickets'];
  for (const row of teams) {
    lines.push(`  ${row.team}: ${row.open}, late ${row.late}`);
  }
  return lines.join('\n');
}
