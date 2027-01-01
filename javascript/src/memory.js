// Every part that touches the world, kept in memory.

import { NotSent } from './desk.js';

// Keeps every email it gets. Nothing leaves the program.
export class FakeMail {
  // Every email that was not refused, oldest first.
  sent = [];
  #refused = new Set();

  // From now on, refuse every email to this address.
  refuse(address) {
    this.#refused.add(address);
  }

  // Keep one email, or refuse it as the real send does. It is an arrow
  // function, so that it can be handed over without its object.
  send = (message) => {
    if (this.#refused.has(message.to)) {
      throw new NotSent(`${message.to} was refused`);
    }
    this.sent.push(message);
  };
}

// Keeps the tickets in a Map, only while the program runs.
export class MemoryTickets {
  #kept = new Map();
  #removed = new Set();

  get(number) {
    if (this.#removed.has(number)) {
      return undefined;
    }
    return structuredClone(this.#kept.get(number));
  }

  brief(number) {
    const ticket = this.get(number);
    if (ticket === undefined) {
      return undefined;
    }
    return { ...ticket, customer: ticket.customer.id };
  }

  active() {
    return [...this.#kept.values()]
      .filter((ticket) => !ticket.closed && !this.#removed.has(ticket.id))
      .map((ticket) => ({ ...ticket, customer: ticket.customer.id }))
      .sort((one, other) => one.due - other.due);
  }

  add(drafts) {
    return drafts.map((draft) => this.#insert(draft));
  }

  #insert(draft) {
    const id = this.#kept.size + 1;
    this.save({ ...draft, id });
    return id;
  }

  save(ticket) {
    const { customer } = ticket;
    // A brief ticket has only a number, so the old customer stays.
    const whole =
      typeof customer === 'number'
        ? this.#kept.get(ticket.id).customer
        : customer;
    this.#kept.set(
      ticket.id,
      structuredClone({ ...ticket, customer: whole }),
    );
  }

  remove(number) {
    this.#removed.add(number);
  }

  // Forget every ticket. The next one is number 1 again.
  clear() {
    this.#kept.clear();
    this.#removed.clear();
  }
}

// The same two customers that storage.reset writes.
export class MemoryCustomers {
  #kept = new Map([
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

  get(email) {
    return structuredClone(this.#kept.get(email));
  }
}

// Keeps everything in memory: no file, and no email leaves.
export class MemoryFactory {
  // A test reads here what was sent.
  mail = new FakeMail();
  #tickets = new MemoryTickets();
  #customers = new MemoryCustomers();

  tickets() {
    return this.#tickets;
  }

  customers() {
    return this.#customers;
  }

  send() {
    return this.mail.send;
  }

  // Start again: two customers and no tickets.
  reset() {
    this.#tickets.clear();
  }

  // Nothing to do: no file is open.
  [Symbol.dispose]() {}
}
