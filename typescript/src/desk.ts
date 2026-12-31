// The support desk: a ticket, from the first email to the last.

import type { DatabaseSync } from 'node:sqlite';

import * as emails from './emails.ts';
import * as rules from './rules.ts';
import * as storage from './storage.ts';
import type { Call, Customer, Ticket, TicketRow } from './ticket.ts';

export const AGENTS = new Map([
  ['Grace', 'grace@example.com'],
  ['Omar', 'omar@example.com'],
  ['Mia', 'mia@example.com'],
]);

// Send hands one email over for delivery. If it comes back without an
// error, the email is on its way.
export type Send = (message: emails.Message) => void;

// The desk cannot do what it was asked.
export class DeskError extends Error {
  override name = 'DeskError';
}

// Open a ticket for a customer, and return its number.
export function submit(
  email: string,
  subject: string,
  category: string,
  priority: string,
  send: Send,
): number {
  using database = storage.connect();
  const call = { email, subject, category, priority };
  const number = add(database, call, Math.floor(Date.now() / 1_000));
  send(emails.opened(find(database, number)));
  return number;
}

// Open a ticket for every call on a list, or for none of them.
export function enter(calls: Call[], send: Send): number[] {
  const now = Math.floor(Date.now() / 1_000);
  using database = storage.connect();
  // If a call is refused, the connection closes before COMMIT. Then
  // SQLite keeps none of the tickets.
  database.exec('BEGIN');
  const numbers = calls.map((call) => add(database, call, now));
  database.exec('COMMIT');
  for (const number of numbers) {
    send(emails.opened(find(database, number)));
  }
  return numbers;
}

// Save one new ticket, opened now, on the connection of the caller.
export function add(database: DatabaseSync, call: Call, now: number): number {
  const { email, subject, category, priority } = call;
  const customer = database
    .prepare('SELECT * FROM customers WHERE email = ?')
    .get(email) as Customer | undefined;
  if (customer === undefined) {
    throw new DeskError(`no customer has the address ${email}`);
  }
  const team = rules.route(category, priority);
  const facts = { category, priority, plan: customer.plan };
  const due = now + rules.hours(facts) * 3_600;
  const { lastInsertRowid } = database
    .prepare(
      `INSERT INTO tickets
        (customer, subject, category, priority, team, opened, due)
        VALUES (?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(customer.id, subject, category, priority, team, now, due);
  return Number(lastInsertRowid);
}

// A ticket, with the customer who sent it.
export function find(database: DatabaseSync, number: number): Ticket {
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
export function assign(number: number, agent: string, send: Send): void {
  const address = AGENTS.get(agent);
  if (address === undefined) {
    throw new DeskError(`no agent is called ${agent}`);
  }
  using database = storage.connect();
  const ticket = find(database, number);
  database
    .prepare('UPDATE tickets SET assignee = ?, started = 1 WHERE id = ?')
    .run(agent, number);
  send(emails.assigned(ticket, address));
}

// Send the agent's answer; the desk now waits for the customer.
export function reply(number: number, text: string, send: Send): void {
  using database = storage.connect();
  const ticket = find(database, number);
  if (ticket.assignee === null) {
    throw new DeskError(`nobody has ticket ${number} yet`);
  }
  database.prepare('UPDATE tickets SET waiting = 1 WHERE id = ?').run(number);
  send(emails.answered(ticket, text));
}

// Close a ticket, and tell everyone who worked on it.
export function close(number: number, send: Send): void {
  using database = storage.connect();
  const ticket = find(database, number);
  database.prepare('UPDATE tickets SET closed = 1 WHERE id = ?').run(number);
  const recipients = [ticket.customer.email];
  if (ticket.assignee !== null) {
    recipients.push(AGENTS.get(ticket.assignee)!);
  }
  for (const recipient of recipients) {
    send(emails.closed(ticket, recipient));
  }
}
