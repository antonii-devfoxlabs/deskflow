// An agent gives the desk more time for a ticket. Three more hours for
// ticket 2: `node src/later.js 2 3`.

import { Hours } from './deadline.js';
import { find } from './desk.js';
import * as screens from './screens.js';
import * as wiring from './wiring.js';

const words = process.argv.slice(2);
if (words.length !== 2) {
  throw new Error('Give the number of the ticket, and the hours.');
}
const number = Number(words[0]);
const hours = new Hours(Number(words[1]));
using factory = wiring.choose(process.env);
const app = wiring.build(factory);
app.desk.postpone(number, hours);
console.log(screens.page(find(app.tickets, number)));
