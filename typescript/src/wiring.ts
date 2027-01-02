// The one place that makes every part and joins them.

import type { DatabaseSync } from 'node:sqlite';

import { Email } from './address.ts';
import * as channels from './channels.ts';
import * as delivery from './delivery.ts';
import {
  type Clock,
  type CustomerRepository,
  Desk,
  type Send,
  type TicketRepository,
} from './desk.ts';
import { guard } from './guard.ts';
import { MemoryFactory } from './memory.ts';
import * as storage from './storage.ts';
import { Chat } from './vendor/chat.ts';
import { Mailer } from './vendor/mailer.ts';
import { Push } from './vendor/push.ts';
import { Sms } from './vendor/sms.ts';

// What a program may ask the tickets for, if it only shows something.
const READS: (keyof TicketRepository)[] = ['get', 'active'];

// The parts of Deskflow, made and joined.
export type App = {
  tickets: TicketRepository;
  send: Send;
  clock: Clock;
  desk: Desk;
};

// Makes the parts that touch the world. They belong together, and all
// of them see the same data.
export interface PartsFactory {
  // The place where the tickets are kept.
  tickets(): TicketRepository;
  // The customers that the tickets belong to.
  customers(): CustomerRepository;
  // The way out for every message.
  send(): Send;
}

// What a program needs: the parts, a fresh start and an end. Disposable
// asks for the method that "using" calls.
export interface ProgramFactory extends PartsFactory, Disposable {
  // Start again: two customers and no tickets.
  reset(): void;
}

type Settings = Record<string, string | undefined>;

// Keeps the data in one SQLite file. Messages go out through the send
// that it was given.
export class SqliteFactory implements ProgramFactory {
  readonly #database: DatabaseSync;
  readonly #send: Send;

  constructor(path: string, send: Send) {
    this.#database = storage.connect(path);
    this.#send = send;
  }

  tickets(): TicketRepository {
    return new storage.SqliteTickets(this.#database);
  }

  customers(): CustomerRepository {
    return new storage.SqliteCustomers(this.#database);
  }

  send(): Send {
    return this.#send;
  }

  // Start again: two customers and no tickets.
  reset(): void {
    storage.reset(this.#database);
  }

  // Close the file. The parts do not work after this. A program that
  // says "using" calls it at its end.
  [Symbol.dispose](): void {
    this.#database.close();
  }
}

// Join the parts of one factory, and no others.
export function build(factory: PartsFactory): App {
  const tickets = factory.tickets();
  const send = factory.send();
  const desk = new Desk(tickets, factory.customers(), send, clock);
  return { tickets, send, clock, desk };
}

// The tickets for a program that only shows something.
export function reader(factory: PartsFactory): TicketRepository {
  return guard(factory.tickets(), READS);
}

// Choose the factory for the place where the program runs.
export function choose(settings: Settings): ProgramFactory {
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
function clock(): number {
  return Math.floor(Date.now() / 1_000);
}
