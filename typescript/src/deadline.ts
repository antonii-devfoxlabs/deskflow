// The time the desk has for an answer.

// Time for an answer: a whole number of hours, from 1 to 72.
export class Hours {
  readonly count: number;

  constructor(count: number) {
    // No rule lets a ticket wait for more than 72 hours.
    if (!Number.isInteger(count) || count < 1 || count > 72) {
      throw new Error(`${count} is not from 1 to 72 hours`);
    }
    this.count = count;
    Object.freeze(this);
  }
}
