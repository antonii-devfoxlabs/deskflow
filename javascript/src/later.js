// An agent gives the desk more time for a ticket. Three more hours for
// ticket 2: `node src/later.js 2 3`.

import { find } from './desk.js';
import * as screens from './screens.js';
import * as wiring from './wiring.js';

const [number, hours] = process.argv.slice(2).map(Number);
if (!number || !hours) {
  throw new Error('Give the number of the ticket, and the hours.');
}
if (hours < 1) {
  throw new Error('Give at least one more hour.');
}
using factory = wiring.choose(process.env);
const app = wiring.build(factory);
app.desk.postpone(number, hours);
console.log(screens.page(find(app.tickets, number)));
