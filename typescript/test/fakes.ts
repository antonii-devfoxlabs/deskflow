// The parts that a test hands in, in place of the real ones.

import {
  type Clock,
  type CustomerRepository,
  NotSent,
  type Send,
  type TicketRepository,
} from '../src/desk.ts';
import type { Message } from '../src/emails.ts';
import type {
  Customer,
  NewTicket,
  Ticket,
  TicketRow,
} from '../src/ticket.ts';
import type { PartsFactory } from '../src/wiring.ts';

// Keeps every email it gets. Nothing leaves the test.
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

// Stands still until the test moves it.
export class FakeClock {
  // In seconds since 1970, like the real time.
  now = 1_800_000_000;

  // Answer with the time, as the real clock does.
  readonly read: Clock = () => this.now;

  // Move the time on.
  forward(hours: number): void {
    this.now += hours * 3_600;
  }
}

// Keeps the tickets in a Map, only while the test runs.
export class MemoryTickets implements TicketRepository {
  readonly #kept = new Map<number, Ticket>();
  readonly #removed = new Set<number>();

  get(number: number): Ticket | undefined {
    if (this.#removed.has(number)) {
      return undefined;
    }
    return structuredClone(this.#kept.get(number));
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
    this.#kept.set(ticket.id, structuredClone(ticket));
  }

  remove(number: number): void {
    this.#removed.add(number);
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
export class MemoryFactory implements PartsFactory {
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
}
