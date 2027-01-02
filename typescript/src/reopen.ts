// A customer writes again, so an agent opens a closed ticket again.
// Grace takes ticket 1: `node src/reopen.ts 1 Grace`.

import * as delivery from './delivery.ts';
import { find } from './desk.ts';
import * as screens from './screens.ts';
import * as wiring from './wiring.ts';

const [number, agent] = process.argv.slice(2);
if (!number || !agent) {
  throw new Error('Give the number of the ticket, and your name.');
}
using factory = wiring.choose(process.env);
const app = wiring.build(factory);
app.desk.reopen(Number(number), agent);
console.log(screens.page(find(app.tickets, Number(number))));
console.log(delivery.sent());
