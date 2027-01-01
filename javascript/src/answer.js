// An agent answers a ticket: `node src/answer.js 2 "Your text"`.

import * as delivery from './delivery.js';
import { find } from './desk.js';
import * as screens from './screens.js';
import * as wiring from './wiring.js';

const [number, text] = process.argv.slice(2);
if (text === undefined) {
  throw new Error('Give the number of the ticket, and your answer.');
}
using factory = wiring.choose(process.env);
const app = wiring.build(factory);
app.desk.reply(Number(number), text);
console.log(screens.page(find(app.tickets, Number(number))));
console.log(delivery.sent());
