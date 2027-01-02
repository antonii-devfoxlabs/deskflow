// Once an hour: somebody who can decide more hears of each late ticket.
// Start it without any word: `node src/escalate.ts`.

import * as delivery from './delivery.ts';
import * as wiring from './wiring.ts';

using factory = wiring.choose(process.env);
for (const [number, name] of wiring.build(factory).desk.escalate()) {
  console.log(`Ticket ${number}: ${name}`);
}
console.log(delivery.sent());
