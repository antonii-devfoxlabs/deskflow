// Two stand-ins for a customer: one that waits, and one that guards.

import type { Email } from './address.ts';
import type { Customer } from './ticket.ts';

// Whoever looks may not see this customer.
export class NotAllowed extends Error {
  override name = 'NotAllowed';
}

// The customer did not come. The next look asks again.
export class NotLoaded extends Error {
  override name = 'NotLoaded';
}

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

  get email(): Email {
    return this.#customer().email;
  }

  get plan(): string {
    return this.#customer().plan;
  }

  #customer(): Customer {
    try {
      this.#loaded ??= this.#load(this.id);
      return this.#loaded;
    } catch (error) {
      const problem = `customer ${this.id} could not be loaded`;
      throw new NotLoaded(problem, { cause: error });
    }
  }
}

// Stands before a customer, and lets nobody look without a yes. Everybody
// may read the number, because a ticket is saved with it.
export class GuardedCustomer implements Customer {
  readonly id: number;
  readonly #customer: Customer;
  readonly #allowed: boolean;

  constructor(customer: Customer, allowed: boolean) {
    this.id = customer.id;
    this.#customer = customer;
    this.#allowed = allowed;
  }

  get name(): string {
    return this.#checked().name;
  }

  get email(): Email {
    return this.#checked().email;
  }

  get plan(): string {
    return this.#checked().plan;
  }

  #checked(): Customer {
    if (!this.#allowed) {
      throw new NotAllowed('you may not see this customer');
    }
    return this.#customer;
  }
}
