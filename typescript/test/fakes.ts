// The parts that a test hands in, in place of the real ones.

import { type Clock, NotSent, type Send } from '../src/desk.ts';
import type { Message } from '../src/emails.ts';

// Keeps every email it gets. Nothing leaves the test.
export class FakeMail {
  // Every email that was not refused, oldest first.
  readonly sent: Message[] = [];
  readonly #refused = new Set<string>();

  // From now on, refuse every email to this address.
  refuse(address: string): void {
    this.#refused.add(address);
  }

  // Keep one email, or refuse it as the real send does. It is an arrow
  // function, so that it can be handed over without its object.
  readonly send: Send = (message) => {
    if (this.#refused.has(message.to)) {
      throw new NotSent(`${message.to} was refused`);
    }
    this.sent.push(message);
  };
}

// Stands still until the test moves it.
export class FakeClock {
  // In seconds since 1970, like the real time.
  now = 1_800_000_000;

  // Answer with the time, as the real clock does.
  readonly read: Clock = () => this.now;

  // Move the time on.
  forward(hours: number): void {
    this.now += hours * 3_600;
  }
}
