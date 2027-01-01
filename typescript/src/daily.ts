// Every morning, before the desk opens: `npm run daily`.

import * as morning from './morning.ts';
import * as screens from './screens.ts';
import { outbox } from './vendor/mailer.ts';
import * as wiring from './wiring.ts';

const app = wiring.build(process.env);
using database = app.database;
for (const address of morning.remind(database, app.send)) {
  console.log(`Not sent: ${address}`);
}
console.log(screens.report(database, app.clock()));
console.log(`Emails sent: ${outbox.length}`);
