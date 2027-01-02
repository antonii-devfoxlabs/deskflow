// An agent waits for another company, so a ticket goes on hold.
// Omar waits for Fast Hosting: `node src/hold.ts 2 "Fast Hosting"`.

import { find } from './desk.ts';
import * as screens from './screens.ts';
import * as wiring from './wiring.ts';

const [number, company] = process.argv.slice(2);
if (!number || !company) {
  throw new Error('Give the number of the ticket, and the company.');
}
using factory = wiring.choose(process.env);
const app = wiring.build(factory);
app.desk.hold(Number(number), company);
console.log(screens.page(find(app.tickets, Number(number))));
