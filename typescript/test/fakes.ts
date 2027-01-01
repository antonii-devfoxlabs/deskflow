// The parts that a test hands in, in place of the real ones.

import { NotSent, type Send } from '../src/desk.ts';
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
