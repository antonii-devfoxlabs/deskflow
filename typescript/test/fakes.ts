// The part that only a test hands in: a clock it can move on.

import type { Clock } from '../src/desk.ts';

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
