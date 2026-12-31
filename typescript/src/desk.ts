// The support desk: a ticket, from the first email to the last.

import * as emails from './emails.ts';
import * as rules from './rules.ts';
import * as storage from './storage.ts';
import type { Customer, Ticket, TicketRow } from './ticket.ts';

const AGENTS = new Map([
  ['Grace', 'grace@example.com'],
  ['Omar', 'omar@example.com'],
]);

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
): number {
  using database = storage.connect();
  const customer = database
    .prepare('SELECT * FROM customers WHERE email = ?')
    .get(email) as Customer | undefined;
  if (customer === undefined) {
    throw new DeskError(`no customer has the address ${email}`);
  }
  const team = rules.route(category, priority);
  const opened = Math.floor(Date.now() / 1_000);
  const due = opened + rules.hours(priority, customer.plan) * 3_600;
  const { lastInsertRowid } = database
    .prepare(
      `INSERT INTO tickets
        (customer, subject, category, priority, team, opened, due)
        VALUES (?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(customer.id, subject, category, priority, team, opened, due);
  const number = Number(lastInsertRowid);
  emails.opened(find(number));
  return number;
}

// A ticket, with the customer who sent it.
export function find(number: number): Ticket {
  using database = storage.connect();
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
  using database = storage.connect();
  database
    .prepare('UPDATE tickets SET assignee = ?, started = 1 WHERE id = ?')
    .run(agent, number);
  emails.assigned(ticket, address);
}

// Send the agent's answer; the desk now waits for the customer.
export function reply(number: number, text: string): void {
  const ticket = find(number);
  if (ticket.assignee === null) {
    throw new DeskError(`nobody has ticket ${number} yet`);
  }
  using database = storage.connect();
  database.prepare('UPDATE tickets SET waiting = 1 WHERE id = ?').run(number);
  emails.answered(ticket, text);
}

// Close a ticket, and tell everyone who worked on it.
export function close(number: number): void {
  const ticket = find(number);
  using database = storage.connect();
  database.prepare('UPDATE tickets SET closed = 1 WHERE id = ?').run(number);
  const recipients = [ticket.customer.email];
  if (ticket.assignee !== null) {
    recipients.push(AGENTS.get(ticket.assignee)!);
  }
  for (const recipient of recipients) {
    emails.closed(ticket, recipient);
  }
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
    `  answer    within ${answerIn} h`,
    `  status    ${rules.status(ticket)}`,
  ].join('\n');
}

// The support manager's list: open and late tickets, by team.
export function report(): string {
  const now = Math.floor(Date.now() / 1_000);
  using database = storage.connect();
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
