// An agent answers a ticket: `node src/answer.js 2 "Your text"`.

import * as screens from './screens.js';
import { outbox } from './vendor/mailer.js';
import * as wiring from './wiring.js';

const [number, text] = process.argv.slice(2);
if (text === undefined) {
  throw new Error('Give the number of the ticket, and your answer.');
}
using factory = wiring.choose(process.env);
const app = wiring.build(factory);
app.desk.reply(Number(number), text);
console.log(screens.page(app.tickets, Number(number)));
console.log(`Emails sent: ${outbox.length}`);
