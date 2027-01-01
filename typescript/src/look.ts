// An agent opens a ticket, and gives their name to ask for more:
// `node src/look.ts 2`, `node src/look.ts 2 customer Omar` or
// `node src/look.ts 2 greeting Omar`.

import { find } from './desk.ts';
import * as screens from './screens.ts';
import * as wiring from './wiring.ts';

const words = process.argv.slice(2);
const [number, word = '', agent = ''] = words;
const known = ['', 'customer', 'greeting'].includes(word);
if (![1, 3].includes(words.length) || !known) {
  throw new Error('Give a number, or also customer or greeting, and a name.');
}
using factory = wiring.choose(process.env);
const app = wiring.build(factory);
const ticket = find(app.tickets, Number(number));
console.log(screens.page(ticket));
if (word === 'customer') {
  console.log(screens.contact(ticket, agent));
}
if (word === 'greeting') {
  console.log(screens.greeting(ticket));
}
