// An agent opens a ticket, and sees its customer only on request:
// `node src/look.js 2` or `node src/look.js 2 customer`.

import { brief, find } from './desk.js';
import * as screens from './screens.js';
import * as wiring from './wiring.js';

const [word, ...rest] = process.argv.slice(2);
const more = rest.join(' ');
if (word === undefined || !['', 'customer'].includes(more)) {
  throw new Error('Give the number of the ticket, then customer or nothing.');
}
const number = Number(word);
using factory = wiring.choose(process.env);
const app = wiring.build(factory);
if (more === 'customer') {
  const ticket = find(app.tickets, number);
  console.log(screens.page(ticket));
  console.log(screens.contact(ticket));
} else {
  console.log(screens.page(brief(app.tickets, number)));
}
