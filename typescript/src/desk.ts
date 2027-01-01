// The support desk: a ticket, from the first email to the last.

import type { DatabaseSync } from 'node:sqlite';

import * as emails from './emails.ts';
import * as rules from './rules.ts';
import * as storage from './storage.ts';
import type {
  Call,
  Customer,
  NewTicket,
  Ticket,
  TicketRow,
} from './ticket.ts';

export const AGENTS = new Map([
  ['Grace', 'grace@example.com'],
  ['Omar', 'omar@example.com'],
  ['Mia', 'mia@example.com'],
]);

// Send hands one email over for delivery. If it comes back without an
// error, the email is on its way. If the email is refused, it throws
// NotSent.
export type Send = (message: emails.Message) => void;

// Clock answers with the time at this moment, in seconds since 1970.
export type Clock = () => number;

// All the tickets of the desk, as if they were in a list. The code
// that uses it does not know where the tickets are kept.
export interface TicketRepository {
  // One ticket with the customer who sent it, or undefined.
  get(number: number): Ticket | undefined;
  // The tickets the desk still works on, the most urgent first. In this
  // list, a ticket has only the number of its customer.
  active(): TicketRow[];
  // Add every new ticket or none, and return their numbers.
  add(drafts: NewTicket[]): number[];
  // Keep a ticket that came from get, as it is now.
  save(ticket: Ticket): void;
  // Hide a ticket from get and active; it is not deleted.
  remove(number: number): void;
}

// All the customers of the desk.
export interface CustomerRepository {
  // The customer with this address, or undefined.
  get(email: string): Customer | undefined;
}

// The desk cannot do what it was asked.
export class DeskError extends Error {
  override name = 'DeskError';
}

// An email was refused, so it is not on its way.
export class NotSent extends Error {
  override name = 'NotSent';
}

// The steps of a ticket, with the parts that they share.
export class Desk {
  readonly #database: DatabaseSync;
  readonly #send: Send;
  readonly #clock: Clock;

  constructor(database: DatabaseSync, send: Send, clock: Clock) {
    this.#database = database;
    this.#send = send;
    this.#clock = clock;
  }

  // Open a ticket for a customer, and return its number.
  submit(
    email: string,
    subject: string,
    category: string,
    priority: string,
  ): number {
    const call = { email, subject, category, priority };
    const number = add(this.#database, call, this.#clock());
    this.#send(emails.opened(find(this.#database, number)));
    return number;
  }

  // Open a ticket for every call on a list, or for none of them.
  enter(calls: Call[]): number[] {
    const now = this.#clock();
    let numbers: number[];
    this.#database.exec('BEGIN');
    try {
      numbers = calls.map((call) => add(this.#database, call, now));
      this.#database.exec('COMMIT');
    } catch (error) {
      // The connection stays open, so the group has to be dropped.
      this.#database.exec('ROLLBACK');
      throw error;
    }
    for (const number of numbers) {
      this.#send(emails.opened(find(this.#database, number)));
    }
    return numbers;
  }

  // Give a ticket to an agent, who starts work on it.
  assign(number: number, agent: string): void {
    const address = AGENTS.get(agent);
    if (address === undefined) {
      throw new DeskError(`no agent is called ${agent}`);
    }
    const ticket = find(this.#database, number);
    this.#database
      .prepare('UPDATE tickets SET assignee = ?, started = 1 WHERE id = ?')
      .run(agent, number);
    this.#send(emails.assigned(ticket, address));
  }

  // Send the agent's answer; the desk now waits for the customer.
  reply(number: number, text: string): void {
    const ticket = find(this.#database, number);
    if (ticket.assignee === null) {
      throw new DeskError(`nobody has ticket ${number} yet`);
    }
    this.#database
      .prepare('UPDATE tickets SET waiting = 1 WHERE id = ?')
      .run(number);
    this.#send(emails.answered(ticket, text));
  }

  // Close a ticket, and tell everyone who worked on it.
  close(number: number): void {
    const ticket = find(this.#database, number);
    this.#database
      .prepare('UPDATE tickets SET closed = 1 WHERE id = ?')
      .run(number);
    const recipients = [ticket.customer.email];
    if (ticket.assignee !== null) {
      recipients.push(AGENTS.get(ticket.assignee)!);
    }
    for (const recipient of recipients) {
      this.#send(emails.closed(ticket, recipient));
    }
  }

  // Remove a ticket that was opened by mistake; nobody is told.
  remove(number: number): void {
    find(this.#database, number);
    storage.remove(this.#database, number);
  }
}

// A new ticket, opened now; only its number is still missing.
export function draft(
  customers: CustomerRepository,
  call: Call,
  now: number,
): NewTicket {
  const { email, subject, category, priority } = call;
  const customer = customers.get(email);
  if (customer === undefined) {
    throw new DeskError(`no customer has the address ${email}`);
  }
  const facts = { category, priority, plan: customer.plan };
  return {
    customer,
    subject,
    category,
    priority,
    team: rules.route(category, priority),
    assignee: null,
    started: 0,
    waiting: 0,
    closed: 0,
    opened: now,
    due: now + rules.hours(facts) * 3_600,
  };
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
  const ticket = storage.get(database, number);
  if (ticket === undefined) {
    throw new DeskError(`there is no ticket ${number}`);
  }
  return ticket;
}
