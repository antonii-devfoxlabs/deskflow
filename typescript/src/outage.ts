// Nobody can work for some hours, so every open ticket gets more time.
// Two more hours for all of them: `node src/outage.ts 2`.

import { Hours } from './deadline.ts';
import * as wiring from './wiring.ts';

const words = process.argv.slice(2);
if (words.length !== 1) {
  throw new Error('Give the hours.');
}
const hours = new Hours(Number(words[0]));
using factory = wiring.choose(process.env);
const moved = wiring.build(factory).desk.postponeAll(hours);
console.log(`Tickets with a new deadline: ${moved}`);
