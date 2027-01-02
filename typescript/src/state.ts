// Where a ticket is: one answer out of four.

const STATES = ['open', 'in progress', 'waiting', 'closed'] as const;

// A ticket is in exactly one of these states.
export type State = (typeof STATES)[number];

// The state with this name. Any other text is an error.
export function readState(text: string): State {
  const state = STATES.find((state) => state === text);
  if (state === undefined) {
    throw new Error(`${text} is not a state of a ticket`);
  }
  return state;
}
