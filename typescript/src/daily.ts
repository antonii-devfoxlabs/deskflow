// Every morning, before the desk opens. Say how to share the tickets,
// turns or fewest: `npm run daily turns`. Then name the agents who are
// away: `node src/daily.ts fewest Grace`.

import * as delivery from './delivery.ts';
import * as morning from './morning.ts';
import * as screens from './screens.ts';
import { WAYS } from './ways.ts';
import * as wiring from './wiring.ts';

const [word = '', ...away] = process.argv.slice(2);
const way = WAYS.get(word);
if (way === undefined) {
  throw new Error('Say how to share the tickets: turns or fewest.');
}
using factory = wiring.choose(process.env);
const app = wiring.build(factory);
for (const [number, agent] of app.desk.distribute(away, way)) {
  console.log(`Ticket ${number}: ${agent}`);
}
for (const address of morning.remind(app.tickets, app.send)) {
  console.log(`Not sent: ${address}`);
}
console.log(screens.report(app.tickets, app.clock()));
console.log(delivery.sent());
