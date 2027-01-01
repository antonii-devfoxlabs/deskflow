// An agent answers a ticket: `node src/answer.ts 2 "Your text"`.

import * as delivery from './delivery.ts';
import { find } from './desk.ts';
import * as screens from './screens.ts';
import * as wiring from './wiring.ts';

const [number, text] = process.argv.slice(2);
if (text === undefined) {
  throw new Error('Give the number of the ticket, and your answer.');
}
using factory = wiring.choose(process.env);
const app = wiring.build(factory);
app.desk.reply(Number(number), text);
console.log(screens.page(find(app.tickets, Number(number))));
console.log(delivery.sent());
