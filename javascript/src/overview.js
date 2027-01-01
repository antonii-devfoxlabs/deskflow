// How many open tickets each category has: `node src/overview.js`.

import * as screens from './screens.js';
import * as wiring from './wiring.js';

using factory = wiring.choose(process.env);
const tickets = wiring.reader(factory);
console.log(screens.overview(tickets.active()));
