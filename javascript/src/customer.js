// Two stand-ins for a customer: one that waits, and one that guards.

// Whoever looks may not see this customer.
export class NotAllowed extends Error {
  name = 'NotAllowed';
}

// The customer did not come. The next look asks again.
export class NotLoaded extends Error {
  name = 'NotLoaded';
}

// Stands where a customer stands, and can be read like one. It knows the
// number. For anything else, it loads the customer.
export class LazyCustomer {
  #load;
  #loaded;

  constructor(number, load) {
    this.id = number;
    this.#load = load;
  }

  get name() {
    return this.#customer().name;
  }

  get email() {
    return this.#customer().email;
  }

  get plan() {
    return this.#customer().plan;
  }

  #customer() {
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
export class GuardedCustomer {
  #customer;
  #allowed;

  constructor(customer, allowed) {
    this.id = customer.id;
    this.#customer = customer;
    this.#allowed = allowed;
  }

  get name() {
    return this.#checked().name;
  }

  get email() {
    return this.#checked().email;
  }

  get plan() {
    return this.#checked().plan;
  }

  #checked() {
    if (!this.#allowed) {
      throw new NotAllowed('you may not see this customer');
    }
    return this.#customer;
  }
}
