// A customer who is loaded at the first look, and only once.

import type { Customer } from './ticket.ts';

// Stands where a customer stands, and can be read like one. It knows the
// number. For anything else, it loads the customer.
export class LazyCustomer implements Customer {
  readonly id: number;
  readonly #load: (number: number) => Customer;
  #loaded: Customer | undefined;

  constructor(number: number, load: (number: number) => Customer) {
    this.id = number;
    this.#load = load;
  }

  get name(): string {
    return this.#customer().name;
  }

  get email(): string {
    return this.#customer().email;
  }

  get plan(): string {
    return this.#customer().plan;
  }

  #customer(): Customer {
    this.#loaded ??= this.#load(this.id);
    return this.#loaded;
  }
}
