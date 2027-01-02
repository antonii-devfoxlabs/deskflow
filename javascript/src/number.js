// The number of a ticket, and what the desk can do with one.

// The number of one ticket. Two of them with one number are equal.
export class TicketId {
  constructor(number) {
    if (!Number.isInteger(number) || number < 1) {
      throw new Error(`${number} is not the number of a ticket`);
    }
    this.number = number;
    Object.freeze(this);
  }

  equals(other) {
    return other instanceof TicketId && other.number === this.number;
  }
}
