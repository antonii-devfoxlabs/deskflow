// The one place that makes every part and joins them.

import type { DatabaseSync } from 'node:sqlite';

import * as delivery from './delivery.ts';
import {
  type Clock,
  Desk,
  type Send,
  type TicketRepository,
} from './desk.ts';
import * as storage from './storage.ts';
import { Mailer } from './vendor/mailer.ts';

// The parts of Deskflow, made and joined.
export type App = {
  database: DatabaseSync;
  tickets: TicketRepository;
  send: Send;
  clock: Clock;
  desk: Desk;
};

// Parts that belong together: all real, or all for practice.
type Family = {
  database: string;
  deliver: Send;
  log: string;
};

type Settings = Record<string, string | undefined>;

// Make every part, after the parts that it needs. A test passes its own
// deliver, so that no real email leaves.
export function build(settings: Settings, deliver?: Send): App {
  const family = choose(settings);
  const database = storage.connect(family.database);
  const tickets = new storage.SqliteTickets(database);
  const customers = new storage.SqliteCustomers(database);
  const send = delivery.logged(deliver ?? family.deliver, family.log);
  const desk = new Desk(tickets, customers, send, clock);
  return { database, tickets, send, clock, desk };
}

// Choose every part that touches the world, in one decision.
function choose(settings: Settings): Family {
  const mode = settings.DESKFLOW_MODE ?? 'real';
  if (mode === 'real') {
    return {
      database: settings.DESKFLOW_DB ?? 'deskflow.db',
      deliver: delivery.through(new Mailer('deskflow')),
      log: settings.DESKFLOW_LOG ?? 'emails.log',
    };
  }
  if (mode === 'practice') {
    return {
      database: 'practice.db',
      deliver: delivery.pretend,
      log: 'practice.log',
    };
  }
  throw new Error(`DESKFLOW_MODE is real or practice, not ${mode}`);
}

// The real time, in seconds since 1970.
function clock(): number {
  return Math.floor(Date.now() / 1_000);
}
