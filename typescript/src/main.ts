// One ticket through the whole desk: `npm start`.

import { brief, find } from './desk.ts';
import * as rules from './rules.ts';
import * as screens from './screens.ts';
import { outbox } from './vendor/mailer.ts';
import * as wiring from './wiring.ts';

using factory = wiring.choose(process.env);
factory.reset();
const app = wiring.build(factory);
const { desk, tickets } = app;
const ticket = desk.submit(
  'ada@example.com',
  'Refund for order 1042',
  'refund',
  'high',
);
const slow = desk.submit(
  'ben@example.com',
  'The app is slow',
  'slow',
  'normal',
);
console.log(screens.page(brief(tickets, ticket)));

desk.assign(ticket, 'Grace');
console.log(`Grace takes it: ${rules.status(find(tickets, ticket))}`);
desk.assign(slow, 'Omar');
desk.reply(ticket, 'Your money is on its way.');
console.log(`Grace answers: ${rules.status(find(tickets, ticket))}`);
desk.close(ticket);
console.log(`Grace closes it: ${rules.status(find(tickets, ticket))}`);

console.log(screens.report(tickets, app.clock()));
console.log(screens.poster());
console.log(`Emails sent: ${outbox.length}`);
