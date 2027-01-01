// An agent opens a ticket for a customer who calls:
// `node src/new.js ada@example.com "The app is slow" slow normal`.

import { brief } from './desk.js';
import * as screens from './screens.js';
import { outbox } from './vendor/mailer.js';
import * as wiring from './wiring.js';

const [email, subject, category, priority] = process.argv.slice(2);
if (!email || !subject || !category || !priority) {
  throw new Error('Give the address, subject, category and priority.');
}
using factory = wiring.choose(process.env);
const app = wiring.build(factory);
const number = app.desk.submit(email, subject, category, priority);
console.log(screens.page(brief(app.tickets, number)));
console.log(`Emails sent: ${outbox.length}`);
