// Every morning, before the desk opens: `npm run daily`. Name the
// agents who are away: `node src/daily.js Grace`.

import * as morning from './morning.js';
import * as screens from './screens.js';
import { outbox } from './vendor/mailer.js';
import * as wiring from './wiring.js';

using factory = wiring.choose(process.env);
const app = wiring.build(factory);
for (const [number, agent] of app.desk.distribute(process.argv.slice(2))) {
  console.log(`Ticket ${number}: ${agent}`);
}
for (const address of morning.remind(app.tickets, app.send)) {
  console.log(`Not sent: ${address}`);
}
console.log(screens.report(app.tickets, app.clock()));
console.log(`Emails sent: ${outbox.length}`);
