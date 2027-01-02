// The one place that makes every part and joins them.

import { Email } from './address.js';
import * as channels from './channels.js';
import * as delivery from './delivery.js';
import { Desk } from './desk.js';
import { guard } from './guard.js';
import { MemoryFactory } from './memory.js';
import * as storage from './storage.js';
import { Chat } from './vendor/chat.js';
import { Mailer } from './vendor/mailer.js';
import { Push } from './vendor/push.js';
import { Sms } from './vendor/sms.js';

/** @import { CustomerRepository, Send, TicketRepository } from './desk.js' */

// What a program may ask the tickets for, if it only shows something.
const READS = ['get', 'active'];

/**
 * Makes the parts that touch the world. They belong together, and all
 * of them see the same data.
 * @typedef {object} PartsFactory
 * @property {() => TicketRepository} tickets
 *   The place where the tickets are kept.
 * @property {() => CustomerRepository} customers
 *   The customers that the tickets belong to.
 * @property {() => Send} send
 *   The way out for every message.
 */

/**
 * What a program needs: the parts, a fresh start with two customers and
 * no tickets, and an end. Disposable asks for the method that "using"
 * calls.
 * @typedef {PartsFactory & Disposable & { reset: () => void }} ProgramFactory
 */

// Keeps the data in one SQLite file. Messages go out through the send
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

/**
 * The tickets for a program that only shows something.
 * @param {PartsFactory} factory
 * @returns {TicketRepository}
 */
export function reader(factory) {
  return guard(factory.tickets(), READS);
}

/**
 * Choose the factory for the place where the program runs.
 * @returns {ProgramFactory}
 */
export function choose(settings) {
  const mode = settings.DESKFLOW_MODE ?? 'real';
  const words = (settings.DESKFLOW_STOPPED ?? '').split(' ');
  // A text with nothing in it still gives one word, an empty one.
  const stopped = words
    .filter((word) => word !== '')
    .map((word) => new Email(word));
  if (mode === 'real') {
    const reached = delivery.reach({
      email: channels.email(new Mailer('deskflow')),
      chat: channels.chat(new Chat('deskflow')),
      sms: channels.sms(new Sms('deskflow')),
      push: channels.push(new Push('deskflow')),
    });
    const allowed = delivery.guarded(reached, stopped);
    return new SqliteFactory(
      'deskflow.db',
      delivery.logged(allowed, 'messages.log'),
    );
  }
  if (mode === 'practice') {
    const allowed = delivery.guarded(delivery.pretend, stopped);
    return new SqliteFactory(
      'practice.db',
      delivery.logged(allowed, 'practice.log'),
    );
  }
  if (mode === 'test') {
    return new MemoryFactory();
  }
  throw new Error(`DESKFLOW_MODE is real, practice or test, not ${mode}`);
}

// The real time, in seconds since 1970.
function clock() {
  return Math.floor(Date.now() / 1_000);
}
