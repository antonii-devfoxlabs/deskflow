// The steps that an agent follows for one ticket, in order. No step is
// on the list twice.
export class Checklist {
  #steps = [];

  constructor(steps) {
    for (const step of steps) {
      this.add(step);
    }
  }

  // Put a step at the end, if it is not on the list yet.
  add(step) {
    if (!this.#steps.includes(step)) {
      this.#steps.push(step);
    }
  }

  [Symbol.iterator]() {
    return this.#steps.values();
  }

  // The same steps, in a checklist of its own.
  clone() {
    return new Checklist(this.#steps);
  }
}
