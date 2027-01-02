// Once an hour: somebody who can decide more hears of each late ticket.
// Start it without any word: `node src/escalate.js`.

import * as delivery from './delivery.js';
import * as wiring from './wiring.js';

using factory = wiring.choose(process.env);
for (const [number, name] of wiring.build(factory).desk.escalate()) {
  console.log(`Ticket ${number}: ${name}`);
}
console.log(delivery.sent());
