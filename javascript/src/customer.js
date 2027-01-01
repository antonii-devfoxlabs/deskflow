// A customer who is loaded at the first look, and only once.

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
    this.#loaded ??= this.#load(this.id);
    return this.#loaded;
  }
}
