// One ticket through the whole desk: `npm start`.

import { deliver } from './delivery.js';
import * as desk from './desk.js';
import * as morning from './morning.js';
import * as rules from './rules.js';
import * as screens from './screens.js';
import * as storage from './storage.js';
import { outbox } from './vendor/mailer.js';

storage.reset();
const ticket = desk.submit(
  'ada@example.com',
  'Refund for order 1042',
  'refund',
  'high',
  deliver,
);
desk.submit('ben@example.com', 'The app is slow', 'slow', 'normal', deliver);
console.log(screens.page(ticket));

desk.assign(ticket, 'Grace', deliver);
console.log(`Grace takes it: ${rules.status(desk.find(ticket))}`);
morning.remind(deliver);
desk.reply(ticket, 'Your money is on its way.', deliver);
console.log(`Grace answers: ${rules.status(desk.find(ticket))}`);
desk.close(ticket, deliver);
console.log(`Grace closes it: ${rules.status(desk.find(ticket))}`);

console.log(screens.report());
console.log(screens.poster());
console.log(`Emails sent: ${outbox.length}`);
