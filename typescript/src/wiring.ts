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

type Settings = Record<string, string | undefined>;

// Make every part, after the parts that it needs. A test passes its own
// deliver, so that no real email leaves.
export function build(
  settings: Settings,
  deliver: Send = mail(settings),
): App {
  const database = storage.connect(settings.DESKFLOW_DB ?? 'deskflow.db');
  const tickets = new storage.SqliteTickets(database);
  const customers = new storage.SqliteCustomers(database);
  const send = delivery.logged(
    deliver,
    settings.DESKFLOW_LOG ?? 'emails.log',
  );
  const desk = new Desk(tickets, customers, send, clock);
  return { database, tickets, send, clock, desk };
}

// The real mail, or one that only pretends to send.
function mail(settings: Settings): Send {
  if (settings.DESKFLOW_MAIL === 'pretend') {
    return delivery.pretend;
  }
  return delivery.through(new Mailer('deskflow'));
}

// The real time, in seconds since 1970.
function clock(): number {
  return Math.floor(Date.now() / 1_000);
}
