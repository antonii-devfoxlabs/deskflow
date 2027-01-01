// How many open tickets each category has: `node src/overview.ts`.

import * as screens from './screens.ts';
import * as wiring from './wiring.ts';

using factory = wiring.choose(process.env);
const app = wiring.build(factory);
console.log(screens.overview(app.tickets.active()));
