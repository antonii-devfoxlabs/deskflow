// The parts that a test hands in, in place of the real ones.

import { NotSent } from '../src/desk.js';

// Keeps every email it gets. Nothing leaves the test.
export class FakeMail {
  // Every email that was not refused, oldest first.
  sent = [];
  #refused = new Set();

  // From now on, refuse every email to this address.
  refuse(address) {
    this.#refused.add(address);
  }

  // Keep one email, or refuse it as the real send does. It is an arrow
  // function, so that it can be handed over without its object.
  send = (message) => {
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
  read = () => this.now;

  // Move the time on.
  forward(hours) {
    this.now += hours * 3_600;
  }
}
