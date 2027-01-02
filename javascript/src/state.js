// Where a ticket is: one answer out of four.

// A ticket is in exactly one of these states.
export const State = Object.freeze({
  OPEN: 'open',
  IN_PROGRESS: 'in progress',
  WAITING: 'waiting',
  CLOSED: 'closed',
});

// The state with this name. Any other text is an error.
export function readState(text) {
  if (!Object.values(State).includes(text)) {
    throw new Error(`${text} is not a state of a ticket`);
  }
  return text;
}
