// Every part that touches the world, kept in memory.

import { Email } from './address.js';
import { NotSent } from './desk.js';
import { State } from './state.js';

// Keeps every message it gets. Nothing leaves the program.
export class FakeMail {
  // Every message that was not refused, oldest first.
  sent = [];
  #refused = new Set();

  // From now on, refuse every message to this address.
  refuse(address) {
    this.#refused.add(address);
  }

  // Keep one message, or refuse it as the real send does. It is an arrow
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
    const ticket = this.#kept.get(number);
    return ticket && { ...ticket, customer: copy(ticket.customer) };
  }

  active() {
    return [...this.#kept.values()]
      .filter(
        (ticket) =>
          ticket.state !== State.CLOSED && !this.#removed.has(ticket.id),
      )
      .map((ticket) => ({ ...ticket, customer: ticket.customer.id }))
      .sort((one, other) => one.deadline.due - other.deadline.due);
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
    const customer = copy(ticket.customer);
    this.#kept.set(ticket.id, { ...ticket, customer });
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

// A customer of their own for whoever asks. All of them can have the same
// Email, because nobody can change it.
function copy(customer) {
  return { ...customer };
}

const TWO_CUSTOMERS = [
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
export class MemoryCustomers {
  #kept = new Map(TWO_CUSTOMERS);

  // Start again with the two customers.
  reset() {
    this.#kept = new Map(TWO_CUSTOMERS);
  }

  get(email) {
    const customer = this.#kept.get(email);
    return customer && copy(customer);
  }

  add(name, email) {
    const id = this.#kept.size + 1;
    this.#kept.set(email.text, { id, name, email, plan: 'basic' });
  }
}

// Keeps everything in memory: no file, and no message leaves.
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
    this.#customers.reset();
  }

  // Nothing to do: no file is open.
  [Symbol.dispose]() {}
}
