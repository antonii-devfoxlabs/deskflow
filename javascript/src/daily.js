// Every morning, before the desk opens: `npm run daily`.

import * as morning from './morning.js';
import * as screens from './screens.js';
import { outbox } from './vendor/mailer.js';
import * as wiring from './wiring.js';

const app = wiring.build(process.env);
using database = app.database;
for (const address of morning.remind(database, app.send)) {
  console.log(`Not sent: ${address}`);
}
console.log(screens.report(database, app.clock()));
console.log(`Emails sent: ${outbox.length}`);
