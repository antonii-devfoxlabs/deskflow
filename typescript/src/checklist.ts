// The steps that an agent follows for one ticket, in order. No step is
// on the list twice.
export class Checklist {
  readonly #steps: string[] = [];

  constructor(steps: Iterable<string>) {
    for (const step of steps) {
      this.add(step);
    }
  }

  // Put a step at the end, if it is not on the list yet.
  add(step: string): void {
    if (!this.#steps.includes(step)) {
      this.#steps.push(step);
    }
  }

  [Symbol.iterator](): Iterator<string> {
    return this.#steps.values();
  }

  // The same steps, in a checklist of its own.
  clone(): Checklist {
    return new Checklist(this.#steps);
  }
}
