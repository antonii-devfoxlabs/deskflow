// The parts that a test hands in, in place of the real ones.

import { NotSent } from '../src/desk.js';

// Keeps every email it gets. Nothing leaves the test.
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

// Stands still until the test moves it.
export class FakeClock {
  // In seconds since 1970, like the real time.
  now = 1_800_000_000;

  // Answer with the time, as the real clock does.
  read = () => this.now;

  // Move the time on.
  forward(hours) {
    this.now += hours * 3_600;
  }
}

// Keeps the tickets in a Map, only while the test runs.
export class MemoryTickets {
  #kept = new Map();
  #removed = new Set();

  get(number) {
    if (this.#removed.has(number)) {
      return undefined;
    }
    return structuredClone(this.#kept.get(number));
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
    this.#kept.set(ticket.id, structuredClone(ticket));
  }

  remove(number) {
    this.#removed.add(number);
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
}
