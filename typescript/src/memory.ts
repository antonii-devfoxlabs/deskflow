// Every part that touches the world, kept in memory.

import { Email } from './address.ts';
import {
  type CustomerRepository,
  NotSent,
  type Send,
  type TicketRepository,
} from './desk.ts';
import type { Message } from './messages.ts';
import type { Customer, NewTicket, Ticket, TicketRow } from './ticket.ts';
import type { ProgramFactory } from './wiring.ts';

// Keeps every message it gets. Nothing leaves the program.
export class FakeMail {
  // Every message that was not refused, oldest first.
  readonly sent: Message[] = [];
  readonly #refused = new Set<string>();

  // From now on, refuse every message to this address.
  refuse(address: string): void {
    this.#refused.add(address);
  }

  // Keep one message, or refuse it as the real send does. It is an arrow
  // function, so that it can be handed over without its object.
  readonly send: Send = (message) => {
    if (this.#refused.has(message.to)) {
      throw new NotSent(`${message.to} was refused`);
    }
    this.sent.push(message);
  };
}

// Keeps the tickets in a Map, only while the program runs.
export class MemoryTickets implements TicketRepository {
  readonly #kept = new Map<number, Ticket>();
  readonly #removed = new Set<number>();

  get(number: number): Ticket | undefined {
    if (this.#removed.has(number)) {
      return undefined;
    }
    const ticket = this.#kept.get(number);
    return ticket && { ...ticket, customer: copy(ticket.customer) };
  }

  active(): TicketRow[] {
    return [...this.#kept.values()]
      .filter((ticket) => !ticket.closed && !this.#removed.has(ticket.id))
      .map((ticket) => ({ ...ticket, customer: ticket.customer.id }))
      .sort((one, other) => one.due - other.due);
  }

  add(drafts: NewTicket[]): number[] {
    return drafts.map((draft) => this.#insert(draft));
  }

  #insert(draft: NewTicket): number {
    const id = this.#kept.size + 1;
    this.save({ ...draft, id });
    return id;
  }

  save(ticket: Ticket): void {
    const customer = copy(ticket.customer);
    this.#kept.set(ticket.id, { ...ticket, customer });
  }

  remove(number: number): void {
    this.#removed.add(number);
  }

  // Forget every ticket. The next one is number 1 again.
  clear(): void {
    this.#kept.clear();
    this.#removed.clear();
  }
}

// A customer of their own for whoever asks. structuredClone would make a
// plain object of an Email, without its method.
function copy(customer: Customer): Customer {
  return { ...customer, email: new Email(customer.email.text) };
}

const TWO_CUSTOMERS: readonly [string, Customer][] = [
  [
    'ada@example.com',
    {
      id: 1,
      name: 'Ada',
      email: new Email('ada@example.com'),
      plan: 'business',
    },
  ],
  [
    'ben@example.com',
    {
      id: 2,
      name: 'Ben',
      email: new Email('ben@example.com'),
      plan: 'basic',
    },
  ],
];

// Starts with the same two customers that storage.reset writes.
export class MemoryCustomers implements CustomerRepository {
  #kept: Map<string, Customer> = new Map(TWO_CUSTOMERS);

  // Start again with the two customers.
  reset(): void {
    this.#kept = new Map(TWO_CUSTOMERS);
  }

  get(email: string): Customer | undefined {
    const customer = this.#kept.get(email);
    return customer && copy(customer);
  }

  add(name: string, email: string): void {
    const id = this.#kept.size + 1;
    this.#kept.set(email, {
      id,
      name,
      email: new Email(email),
      plan: 'basic',
    });
  }
}

// Keeps everything in memory: no file, and no message leaves.
export class MemoryFactory implements ProgramFactory {
  // A test reads here what was sent.
  readonly mail = new FakeMail();
  readonly #tickets = new MemoryTickets();
  readonly #customers = new MemoryCustomers();

  tickets(): TicketRepository {
    return this.#tickets;
  }

  customers(): CustomerRepository {
    return this.#customers;
  }

  send(): Send {
    return this.mail.send;
  }

  // Start again: two customers and no tickets.
  reset(): void {
    this.#tickets.clear();
    this.#customers.reset();
  }

  // Nothing to do: no file is open.
  [Symbol.dispose](): void {}
}
