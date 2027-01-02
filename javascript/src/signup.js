// An agent puts a new customer on the list:
// `node src/signup.js Cleo cleo@example.com`.

import * as wiring from './wiring.js';

const [name, email] = process.argv.slice(2);
if (!name || !email) {
  throw new Error('Give the name and the address of the customer.');
}
using factory = wiring.choose(process.env);
wiring.build(factory).desk.signup(name, email);
console.log(`${name} is on the list: ${email}`);
