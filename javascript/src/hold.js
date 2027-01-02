// An agent waits for another company, so a ticket goes on hold.
// Omar waits for Fast Hosting: `node src/hold.js 2 "Fast Hosting"`.

import { find } from './desk.js';
import * as screens from './screens.js';
import * as wiring from './wiring.js';

const [number, company] = process.argv.slice(2);
if (!number || !company) {
  throw new Error('Give the number of the ticket, and the company.');
}
using factory = wiring.choose(process.env);
const app = wiring.build(factory);
app.desk.hold(Number(number), company);
console.log(screens.page(find(app.tickets, Number(number))));
