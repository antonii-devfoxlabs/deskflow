// How many open tickets each category has: `node src/overview.js`.

import * as screens from './screens.js';
import * as wiring from './wiring.js';

using factory = wiring.choose(process.env);
const app = wiring.build(factory);
console.log(screens.overview(app.tickets.active()));
