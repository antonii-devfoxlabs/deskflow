// Every part that touches the world, kept in memory.

import {
  type CustomerRepository,
  NotSent,
  type Send,
  type TicketRepository,
} from './desk.ts';
import type { Message } from './emails.ts';
import type { Customer, NewTicket, Ticket, TicketRow } from './ticket.ts';
import type { ProgramFactory } from './wiring.ts';

// Keeps every email it gets. Nothing leaves the program.
export class FakeMail {
  // Every email that was not refused, oldest first.
  readonly sent: Message[] = [];
  readonly #refused = new Set<string>();

  // From now on, refuse every email to this address.
  refuse(address: string): void {
    this.#refused.add(address);
  }

  // Keep one email, or refuse it as the real send does. It is an arrow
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
    return structuredClone(this.#kept.get(number));
  }

  brief(number: number): TicketRow | undefined {
    const ticket = this.get(number);
    if (ticket === undefined) {
      return undefined;
    }
    return { ...ticket, customer: ticket.customer.id };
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

  save(ticket: Ticket | TicketRow): void {
    const { customer } = ticket;
    // A brief ticket has only a number, so the old customer stays.
    const whole =
      typeof customer === 'number'
        ? this.#kept.get(ticket.id)!.customer
        : customer;
    this.#kept.set(
      ticket.id,
      structuredClone({ ...ticket, customer: whole }),
    );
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

// The same two customers that storage.reset writes.
export class MemoryCustomers implements CustomerRepository {
  readonly #kept = new Map<string, Customer>([
    [
      'ada@example.com',
      {
        id: 1,
        name: 'Ada',
        email: 'ada@example.com',
        plan: 'business',
      },
    ],
    [
      'ben@example.com',
      { id: 2, name: 'Ben', email: 'ben@example.com', plan: 'basic' },
    ],
  ]);

  get(email: string): Customer | undefined {
    return structuredClone(this.#kept.get(email));
  }
}

// Keeps everything in memory: no file, and no email leaves.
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
  }

  // Nothing to do: no file is open.
  [Symbol.dispose](): void {}
}
