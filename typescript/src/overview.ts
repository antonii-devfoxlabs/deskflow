// How many open tickets each category has: `node src/overview.ts`.

import * as screens from './screens.ts';
import * as wiring from './wiring.ts';

using factory = wiring.choose(process.env);
const tickets = wiring.reader(factory);
console.log(screens.overview(tickets.active()));
