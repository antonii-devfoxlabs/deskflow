// An agent waits for somebody else, so a ticket goes on hold.
// Omar waits for the bank: `node src/hold.ts 2`.

import { find } from './desk.ts';
import * as screens from './screens.ts';
import * as wiring from './wiring.ts';

const [number] = process.argv.slice(2);
if (!number) {
  throw new Error('Give the number of the ticket.');
}
using factory = wiring.choose(process.env);
const app = wiring.build(factory);
app.desk.hold(Number(number));
console.log(screens.page(find(app.tickets, Number(number))));
