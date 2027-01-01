// An agent opens a ticket, and sees its customer only on request:
// `node src/look.ts 2` or `node src/look.ts 2 customer`.

import { find } from './desk.ts';
import * as screens from './screens.ts';
import * as wiring from './wiring.ts';

const [word, ...rest] = process.argv.slice(2);
const more = rest.join(' ');
if (word === undefined || !['', 'customer'].includes(more)) {
  throw new Error('Give the number of the ticket, then customer or nothing.');
}
const number = Number(word);
using factory = wiring.choose(process.env);
const app = wiring.build(factory);
const ticket = find(app.tickets, number);
console.log(screens.page(ticket));
if (more === 'customer') {
  console.log(screens.contact(ticket));
}
