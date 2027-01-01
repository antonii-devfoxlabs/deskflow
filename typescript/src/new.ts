// An agent opens a ticket for a customer who calls:
// `node src/new.ts ada@example.com "The app is slow" slow normal`.

import { brief } from './desk.ts';
import * as screens from './screens.ts';
import { outbox } from './vendor/mailer.ts';
import * as wiring from './wiring.ts';

const [email, subject, category, priority] = process.argv.slice(2);
if (!email || !subject || !category || !priority) {
  throw new Error('Give the address, subject, category and priority.');
}
using factory = wiring.choose(process.env);
const app = wiring.build(factory);
const number = app.desk.submit(email, subject, category, priority);
console.log(screens.page(brief(app.tickets, number)));
console.log(`Emails sent: ${outbox.length}`);
