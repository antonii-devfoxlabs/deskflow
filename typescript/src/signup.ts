// An agent puts a new customer on the list:
// `node src/signup.ts Cleo cleo@example.com`.

import { Email } from './address.ts';
import * as wiring from './wiring.ts';

const [name, text] = process.argv.slice(2);
if (!name || !text) {
  throw new Error('Give the name and the address of the customer.');
}
const email = new Email(text);
using factory = wiring.choose(process.env);
wiring.build(factory).desk.signup(name, email);
console.log(`${name} is on the list: ${email.text}`);
