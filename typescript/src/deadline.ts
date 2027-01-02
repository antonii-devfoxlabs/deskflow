// The time the desk has for an answer.

// The desk keeps every time in seconds. This is one hour.
export const HOUR = 3_600;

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

  // Make the hours from a text that somebody typed, such as 3h.
  static read(text: string): Hours {
    if (!/^-?[0-9]+h$/.test(text)) {
      throw new Error(`${text} is not a text such as 3h`);
    }
    return new Hours(Number(text.slice(0, -1)));
  }
}

// When a ticket came, and when the desk must answer it at last. SLA is
// short for service level agreement: the time that the desk promises to
// its customers. Both times are in seconds since 1970.
export class SlaDeadline {
  readonly opened: number;
  readonly due: number;

  constructor(opened: number, due: number) {
    if (
      !Number.isInteger(opened) ||
      !Number.isInteger(due) ||
      due <= opened
    ) {
      throw new Error(`due ${due} is not after ${opened}`);
    }
    this.opened = opened;
    this.due = due;
    Object.freeze(this);
  }

  // The deadline of a new ticket.
  static first(opened: number, hours: Hours): SlaDeadline {
    return new SlaDeadline(opened, opened + hours.count * HOUR);
  }

  // A new deadline, this many hours after this one.
  later(hours: Hours): SlaDeadline {
    return new SlaDeadline(this.opened, this.due + hours.count * HOUR);
  }

  // The full hours from the first message to the deadline.
  hours(): number {
    return Math.floor((this.due - this.opened) / HOUR);
  }

  // The full hours from the deadline to this moment.
  over(now: number): number {
    return Math.floor((now - this.due) / HOUR);
  }
}
