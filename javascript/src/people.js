// Who is at the desk, and whom each person asks next.

import { DeskError } from './errors.js';

// Somebody at the desk.
export class Person {
  /**
   * @param {string} name
   * @param {string} email
   * @param {number} euros Gives back up to this much, and asks nobody.
   * @param {Person | null} above The person to ask next, or nobody.
   * @param {number} hours Looks after a ticket until it is this late.
   */
  constructor(name, email, euros, above = null, hours = 0) {
    this.name = name;
    this.email = email;
    this.euros = euros;
    this.above = above;
    this.hours = hours;
    Object.freeze(this);
  }

  /**
   * The first person, from here upward, who may say yes.
   * @param {number} euros
   * @returns {Person}
   */
  decides(euros) {
    if (euros <= this.euros) return this;
    if (this.above === null) {
      throw new DeskError('nobody at the desk may decide this');
    }
    return this.above.decides(euros);
  }

  /**
   * The person, from here upward, for a ticket this many hours late. The
   * last person cannot pass it on, however late it is.
   * @param {number} late
   * @returns {Person}
   */
  helps(late) {
    if (this.above === null || late < this.hours) return this;
    return this.above.helps(late);
  }
}

export const THEO = new Person('Theo', 'theo@example.com', 5_000);
export const FRIDA = new Person('Frida', 'frida@example.com', 500, THEO, 2);
export const GRACE = new Person('Grace', 'grace@example.com', 50, FRIDA);
export const OMAR = new Person('Omar', 'omar@example.com', 50, FRIDA);
export const MIA = new Person('Mia', 'mia@example.com', 50, FRIDA);

export const PEOPLE = new Map(
  [GRACE, OMAR, MIA, FRIDA, THEO].map((each) => [each.name, each]),
);
