// One ticket through the whole desk: `npm start`.

import { deliver } from './delivery.ts';
import * as desk from './desk.ts';
import * as morning from './morning.ts';
import * as rules from './rules.ts';
import * as screens from './screens.ts';
import * as storage from './storage.ts';
import { outbox } from './vendor/mailer.ts';

using database = storage.connect();
storage.reset(database);
const ticket = desk.submit(
  'ada@example.com',
  'Refund for order 1042',
  'refund',
  'high',
  deliver,
);
desk.submit('ben@example.com', 'The app is slow', 'slow', 'normal', deliver);
console.log(screens.page(database, ticket));

desk.assign(ticket, 'Grace', deliver);
console.log(`Grace takes it: ${rules.status(desk.find(database, ticket))}`);
morning.remind(database, deliver);
desk.reply(ticket, 'Your money is on its way.', deliver);
console.log(`Grace answers: ${rules.status(desk.find(database, ticket))}`);
desk.close(ticket, deliver);
console.log(`Grace closes it: ${rules.status(desk.find(database, ticket))}`);

console.log(screens.report(database, Math.floor(Date.now() / 1_000)));
console.log(screens.poster());
console.log(`Emails sent: ${outbox.length}`);
