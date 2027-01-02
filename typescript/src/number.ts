// The number of a ticket, and what the desk can do with one.

// The number of one ticket, checked when it is made.
export class TicketId {
  number: number;

  constructor(number: number) {
    if (!Number.isInteger(number) || number < 1) {
      throw new Error(`${number} is not the number of a ticket`);
    }
    this.number = number;
  }
}
