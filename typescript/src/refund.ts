// A customer gets money back, or somebody is asked for a yes. Grace gives
// back 20 euros: `node src/refund.ts 1 20 Grace`.

import * as delivery from './delivery.ts';
import * as wiring from './wiring.ts';

const words = process.argv.slice(2);
if (words.length !== 3) {
  throw new Error('Give the number of the ticket, the euros and your name.');
}
const [number, euros] = [Number(words[0]), Number(words[1])];
using factory = wiring.choose(process.env);
const name = wiring.build(factory).desk.refund(number, euros, words[2]!);
console.log(`Ticket ${number}, ${euros} euros: ${name} decides`);
console.log(delivery.sent());
