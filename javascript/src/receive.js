// A customer writes back, and the desk gets the text.
// Ben writes about ticket 2: `node src/receive.js 2 "It works now."`.

import * as delivery from './delivery.js';
import { find } from './desk.js';
import * as screens from './screens.js';
import * as wiring from './wiring.js';

const [number, text] = process.argv.slice(2);
if (!number || !text) {
  throw new Error("Give the number of the ticket, and the customer's text.");
}
using factory = wiring.choose(process.env);
const app = wiring.build(factory);
app.desk.receive(Number(number), text);
console.log(screens.page(find(app.tickets, Number(number))));
console.log(delivery.sent());
