// One ticket through the whole desk: `npm start`.

import { find } from './desk.js';
import { MemoryFactory } from './memory.js';
import * as rules from './rules.js';
import * as screens from './screens.js';
import { outbox } from './vendor/mailer.js';
import * as wiring from './wiring.js';

if (process.env.DESKFLOW_MODE === 'test') {
  // A test starts this program: no file, and no email leaves.
  run(new MemoryFactory());
} else {
  using factory = wiring.choose(process.env);
  run(factory);
}

function run(factory) {
  const app = wiring.build(factory);
  const { desk, tickets } = app;
  const ticket = desk.submit(
    'ada@example.com',
    'Refund for order 1042',
    'refund',
    'high',
  );
  const slow = desk.submit(
    'ben@example.com',
    'The app is slow',
    'slow',
    'normal',
  );
  console.log(screens.page(tickets, ticket));

  desk.assign(ticket, 'Grace');
  console.log(`Grace takes it: ${rules.status(find(tickets, ticket))}`);
  desk.assign(slow, 'Omar');
  desk.reply(ticket, 'Your money is on its way.');
  console.log(`Grace answers: ${rules.status(find(tickets, ticket))}`);
  desk.close(ticket);
  console.log(`Grace closes it: ${rules.status(find(tickets, ticket))}`);

  console.log(screens.report(tickets, app.clock()));
  console.log(screens.poster());
  console.log(`Emails sent: ${outbox.length}`);
}
