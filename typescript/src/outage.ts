// Nobody can work for some hours, so every open ticket gets more time.
// Two more hours for all of them: `node src/outage.ts 2`.

import * as wiring from './wiring.ts';

const hours = Number(process.argv[2]);
if (!hours) {
  throw new Error('Give the hours.');
}
using factory = wiring.choose(process.env);
const moved = wiring.build(factory).desk.postponeAll(hours);
console.log(`Tickets with a new deadline: ${moved}`);
