// The part that only a test hands in: a clock it can move on.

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
