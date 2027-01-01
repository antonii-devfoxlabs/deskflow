// The one place that makes every part and joins them.

import * as delivery from './delivery.js';
import { Desk } from './desk.js';
import * as storage from './storage.js';
import { Mailer } from './vendor/mailer.js';

// Make every part, after the parts that it needs. A test passes its own
// deliver, so that no real email leaves.
export function build(settings, deliver) {
  const family = choose(settings);
  const database = storage.connect(family.database);
  const tickets = new storage.SqliteTickets(database);
  const customers = new storage.SqliteCustomers(database);
  const send = delivery.logged(deliver ?? family.deliver, family.log);
  const desk = new Desk(tickets, customers, send, clock);
  return { database, tickets, send, clock, desk };
}

// Choose every part that touches the world, in one decision.
function choose(settings) {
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
function clock() {
  return Math.floor(Date.now() / 1_000);
}
