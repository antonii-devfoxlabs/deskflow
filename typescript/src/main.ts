// One ticket through the whole desk: `npm start`.

import * as delivery from './delivery.ts';
import { Desk, find } from './desk.ts';
import * as morning from './morning.ts';
import * as rules from './rules.ts';
import * as screens from './screens.ts';
import * as storage from './storage.ts';
import { Mailer, outbox } from './vendor/mailer.ts';

// The real time, in seconds since 1970.
function clock(): number {
  return Math.floor(Date.now() / 1_000);
}

using database = storage.connect(process.env.DESKFLOW_DB ?? 'deskflow.db');
storage.reset(database);
const send = delivery.through(new Mailer('deskflow'));
const desk = new Desk(database, send, clock);
const ticket = desk.submit(
  'ada@example.com',
  'Refund for order 1042',
  'refund',
  'high',
);
desk.submit('ben@example.com', 'The app is slow', 'slow', 'normal');
console.log(screens.page(database, ticket));

desk.assign(ticket, 'Grace');
console.log(`Grace takes it: ${rules.status(find(database, ticket))}`);
morning.remind(database, send);
desk.reply(ticket, 'Your money is on its way.');
console.log(`Grace answers: ${rules.status(find(database, ticket))}`);
desk.close(ticket);
console.log(`Grace closes it: ${rules.status(find(database, ticket))}`);

console.log(screens.report(database, clock()));
console.log(screens.poster());
console.log(`Emails sent: ${outbox.length}`);
