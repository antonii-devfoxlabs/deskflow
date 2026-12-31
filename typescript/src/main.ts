// One ticket through the whole desk: `npm start`.

import { find } from './desk.ts';
import * as morning from './morning.ts';
import * as rules from './rules.ts';
import * as screens from './screens.ts';
import * as storage from './storage.ts';
import { outbox } from './vendor/mailer.ts';
import * as wiring from './wiring.ts';

const app = wiring.build(process.env);
const desk = app.desk;
using database = app.database;
storage.reset(database);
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
morning.remind(database, app.send);
desk.reply(ticket, 'Your money is on its way.');
console.log(`Grace answers: ${rules.status(find(database, ticket))}`);
desk.close(ticket);
console.log(`Grace closes it: ${rules.status(find(database, ticket))}`);

console.log(screens.report(database, app.clock()));
console.log(screens.poster());
console.log(`Emails sent: ${outbox.length}`);
