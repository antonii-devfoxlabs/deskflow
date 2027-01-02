// The number of a ticket, and what the desk can do with one.

// The number of one ticket. Two with the same number are equal.
export class TicketId {
  readonly number: number;

  constructor(number: number) {
    if (!Number.isInteger(number) || number < 1) {
      throw new Error(`${number} is not the number of a ticket`);
    }
    this.number = number;
    Object.freeze(this);
  }

  // Make the number from a text that somebody typed, such as 24.
  static read(text: string): TicketId {
    if (!/^[0-9]+$/.test(text)) {
      throw new Error(`${text} is not the number of a ticket`);
    }
    return new TicketId(Number(text));
  }

  equals(other: TicketId): boolean {
    return other.number === this.number;
  }
}
