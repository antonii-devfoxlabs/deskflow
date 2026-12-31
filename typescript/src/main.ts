// One ticket through the whole desk: `npm start`.

import * as desk from './desk.ts';
import * as rules from './rules.ts';
import * as screens from './screens.ts';
import * as storage from './storage.ts';
import { outbox } from './vendor/mailer.ts';

storage.reset();
const ticket = desk.submit(
  'ada@example.com',
  'Refund for order 1042',
  'refund',
  'high',
);
desk.submit('ben@example.com', 'The app is slow', 'slow', 'normal');
console.log(screens.page(ticket));

desk.assign(ticket, 'Grace');
console.log(`Grace takes it: ${rules.status(desk.find(ticket))}`);
desk.reply(ticket, 'Your money is on its way.');
console.log(`Grace answers: ${rules.status(desk.find(ticket))}`);
desk.close(ticket);
console.log(`Grace closes it: ${rules.status(desk.find(ticket))}`);

console.log(screens.report());
console.log(screens.poster());
console.log(`Emails sent: ${outbox.length}`);
