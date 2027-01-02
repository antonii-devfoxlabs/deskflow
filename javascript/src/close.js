// An agent closes the tickets that are done. Two tickets at once:
// `node src/close.js 2 3`.

import * as delivery from './delivery.js';
import { TicketId } from './number.js';
import * as wiring from './wiring.js';

const words = process.argv.slice(2);
if (words.length === 0) {
  throw new Error('Give the numbers of the tickets.');
}
const tickets = words.map((word) => new TicketId(Number(word)));
using factory = wiring.choose(process.env);
for (const ticket of wiring.build(factory).desk.closeAll(tickets)) {
  console.log(`Ticket ${ticket.number} is closed`);
}
console.log(delivery.sent());
