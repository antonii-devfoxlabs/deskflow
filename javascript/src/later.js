// An agent gives the desk more time for a ticket. Three more hours for
// ticket 2: `node src/later.js 2 3h`.

import { Hours } from './deadline.js';
import { find } from './desk.js';
import { TicketId } from './number.js';
import * as screens from './screens.js';
import * as wiring from './wiring.js';

const words = process.argv.slice(2);
if (words.length !== 2) {
  throw new Error('Give the number of the ticket, and the hours.');
}
const ticket = TicketId.read(words[0]);
const hours = Hours.read(words[1]);
using factory = wiring.choose(process.env);
const app = wiring.build(factory);
app.desk.postpone(ticket, hours);
console.log(screens.page(find(app.tickets, ticket.number)));
