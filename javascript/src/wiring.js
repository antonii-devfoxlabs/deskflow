// The one place that makes every part and joins them.

import * as delivery from './delivery.js';
import { Desk } from './desk.js';
import * as storage from './storage.js';
import { Mailer } from './vendor/mailer.js';

/** @import { CustomerRepository, Send, TicketRepository } from './desk.js' */

/**
 * Makes the parts that touch the world. They belong together, and all
 * of them see the same data.
 * @typedef {object} PartsFactory
 * @property {() => TicketRepository} tickets
 *   The place where the tickets are kept.
 * @property {() => CustomerRepository} customers
 *   The customers that the tickets belong to.
 * @property {() => Send} send
 *   The way out for every email.
 */

// Keeps the data in one SQLite file. Emails go out through the send
// that it was given.
export class SqliteFactory {
  #database;
  #send;

  constructor(path, send) {
    this.#database = storage.connect(path);
    this.#send = send;
  }

  tickets() {
    return new storage.SqliteTickets(this.#database);
  }

  customers() {
    return new storage.SqliteCustomers(this.#database);
  }

  send() {
    return this.#send;
  }

  // Start again: two customers and no tickets.
  reset() {
    storage.reset(this.#database);
  }

  // Close the file. The parts do not work after this. A program that
  // says "using" calls it at its end.
  [Symbol.dispose]() {
    this.#database.close();
  }
}

/**
 * Join the parts of one factory, and no others.
 * @param {PartsFactory} factory
 */
export function build(factory) {
  const tickets = factory.tickets();
  const send = factory.send();
  const desk = new Desk(tickets, factory.customers(), send, clock);
  return { tickets, send, clock, desk };
}

// Choose every part that touches the world, in one decision.
export function choose(settings) {
  const mode = settings.DESKFLOW_MODE ?? 'real';
  if (mode === 'real') {
    const mail = delivery.through(new Mailer('deskflow'));
    return new SqliteFactory(
      settings.DESKFLOW_DB ?? 'deskflow.db',
      delivery.logged(mail, settings.DESKFLOW_LOG ?? 'emails.log'),
    );
  }
  if (mode === 'practice') {
    return new SqliteFactory(
      'practice.db',
      delivery.logged(delivery.pretend, 'practice.log'),
    );
  }
  throw new Error(`DESKFLOW_MODE is real or practice, not ${mode}`);
}

// The real time, in seconds since 1970.
function clock() {
  return Math.floor(Date.now() / 1_000);
}
