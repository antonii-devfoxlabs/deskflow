// The number of a ticket, and what the desk can do with one.

// The number of one ticket. Two of them with one number are equal.
export class TicketId {
  readonly number: number;

  constructor(number: number) {
    if (!Number.isInteger(number) || number < 1) {
      throw new Error(`${number} is not the number of a ticket`);
    }
    this.number = number;
    Object.freeze(this);
  }

  equals(other: TicketId): boolean {
    return other.number === this.number;
  }
}
