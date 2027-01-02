// A customer writes again, so an agent opens a closed ticket again.
// Grace takes ticket 1: `node src/reopen.js 1 Grace`.

import * as delivery from './delivery.js';
import { find } from './desk.js';
import * as screens from './screens.js';
import * as wiring from './wiring.js';

const [number, agent] = process.argv.slice(2);
if (!number || !agent) {
  throw new Error('Give the number of the ticket, and your name.');
}
using factory = wiring.choose(process.env);
const app = wiring.build(factory);
app.desk.reopen(Number(number), agent);
console.log(screens.page(find(app.tickets, Number(number))));
console.log(delivery.sent());
