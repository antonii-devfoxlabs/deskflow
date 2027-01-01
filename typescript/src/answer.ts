// An agent answers a ticket: `node src/answer.ts 2 "Your text"`.

import * as screens from './screens.ts';
import { outbox } from './vendor/mailer.ts';
import * as wiring from './wiring.ts';

const [number, text] = process.argv.slice(2);
if (text === undefined) {
  throw new Error('Give the number of the ticket, and your answer.');
}
const app = wiring.build(process.env);
using database = app.database;
app.desk.reply(Number(number), text);
console.log(screens.page(app.tickets, Number(number)));
console.log(`Emails sent: ${outbox.length}`);
