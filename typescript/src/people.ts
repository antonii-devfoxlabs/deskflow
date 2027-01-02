// Who is at the desk, and whom each person asks next.

import { DeskError } from './errors.ts';

// Somebody at the desk.
export class Person {
  readonly name: string;
  readonly email: string;
  // Gives back up to this many euros, and asks nobody.
  readonly euros: number;
  // The person to ask next. The last one has nobody.
  readonly above: Person | null;

  constructor(
    name: string,
    email: string,
    euros: number,
    above: Person | null = null,
  ) {
    this.name = name;
    this.email = email;
    this.euros = euros;
    this.above = above;
    Object.freeze(this);
  }

  // The first person, from here upward, who may say yes.
  decides(euros: number): Person {
    if (euros <= this.euros) return this;
    if (this.above === null) {
      throw new DeskError('nobody at the desk may decide this');
    }
    return this.above.decides(euros);
  }
}

export const THEO = new Person('Theo', 'theo@example.com', 5_000);
export const FRIDA = new Person('Frida', 'frida@example.com', 500, THEO);
export const GRACE = new Person('Grace', 'grace@example.com', 50, FRIDA);
export const OMAR = new Person('Omar', 'omar@example.com', 50, FRIDA);
export const MIA = new Person('Mia', 'mia@example.com', 50, FRIDA);

export const PEOPLE: ReadonlyMap<string, Person> = new Map(
  [GRACE, OMAR, MIA, FRIDA, THEO].map((each) => [each.name, each]),
);
