// An agent opens the same ticket for one customer or for many. The
// first word is a template, or the number of a ticket to repeat:
// `node src/repeat.ts password ada@example.com ben@example.com`.

import { find } from './desk.ts';
import * as screens from './screens.ts';
import * as templates from './templates.ts';
import { outbox } from './vendor/mailer.ts';
import * as wiring from './wiring.ts';

const [source, ...addresses] = process.argv.slice(2);
if (source === undefined || addresses.length === 0) {
  throw new Error("Give a template or a ticket's number, and the addresses.");
}
using factory = wiring.choose(process.env);
const app = wiring.build(factory);
const template = /^\d+$/.test(source)
  ? templates.like(find(app.tickets, Number(source)))
  : templates.find(source);
const calls = addresses.map((email) => templates.clone(template, email));
const numbers = app.desk.enter(calls);
for (const [index, call] of calls.entries()) {
  const ticket = find(app.tickets, numbers[index]!);
  if (ticket.customer.plan === 'business') {
    call.steps.push('Call back in an hour');
  }
  console.log(screens.page(app.tickets, ticket.id, call.steps));
}
console.log(`Emails sent: ${outbox.length}`);
