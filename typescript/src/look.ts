// An agent opens a ticket, and gives their name to ask for more:
// `node src/look.ts 2`, `node src/look.ts 2 customer Omar` or
// `node src/look.ts 2 greeting Omar`.

import { NotAllowed, NotLoaded } from './customer.ts';
import { findFor } from './desk.ts';
import * as screens from './screens.ts';
import type { Ticket } from './ticket.ts';
import * as wiring from './wiring.ts';

const words = process.argv.slice(2);
const [number, word = '', agent = ''] = words;
const known = ['', 'customer', 'greeting'].includes(word);
if (![1, 3].includes(words.length) || !known) {
  throw new Error('Give a number, or also customer or greeting, and a name.');
}
using factory = wiring.choose(process.env);
const app = wiring.build(factory);
const ticket = findFor(app.tickets, Number(number), agent);
// Whoever opens a ticket starts work on it.
app.tickets.save({ ...ticket, started: 1 });
console.log(screens.page(ticket));
if (word !== '') {
  console.log(more(ticket, word));
}

// The line that the agent asked for, or why there is none.
function more(ticket: Ticket, word: string): string {
  try {
    return word === 'customer'
      ? screens.contact(ticket)
      : screens.greeting(ticket);
  } catch (error) {
    if (error instanceof NotAllowed || error instanceof NotLoaded) {
      return `  ${word}  ${error.message}`;
    }
    throw error;
  }
}
