// The one place that makes every part and joins them.

import * as delivery from './delivery.js';
import { Desk } from './desk.js';
import * as storage from './storage.js';
import { Mailer } from './vendor/mailer.js';

// Make every part, after the parts that it needs. A test passes its own
// deliver, so that no real email leaves.
export function build(
  settings,
  deliver = delivery.through(new Mailer('deskflow')),
) {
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

// The real time, in seconds since 1970.
function clock() {
  return Math.floor(Date.now() / 1_000);
}
