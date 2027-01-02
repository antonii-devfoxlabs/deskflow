// Where a ticket is, and what the desk can do with it there.

import { DeskError } from './errors.ts';
import type { Ticket } from './ticket.ts';

const STATES = [
  'open',
  'in progress',
  'waiting',
  'on hold',
  'closed',
] as const;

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

export type Step =
  | 'assign'
  | 'postpone'
  | 'reply'
  | 'receive'
  | 'close'
  | 'reopen'
  | 'hold';

// Where each step takes a ticket. A step that is not in the row of a state
// is refused there.
export const MOVES: Record<State, Partial<Record<Step, State>>> = {
  open: {
    assign: 'in progress',
    postpone: 'open',
    receive: 'open',
    close: 'closed',
  },
  'in progress': {
    assign: 'in progress',
    postpone: 'in progress',
    reply: 'waiting',
    receive: 'in progress',
    close: 'closed',
    hold: 'on hold',
  },
  waiting: {
    assign: 'in progress',
    postpone: 'waiting',
    reply: 'waiting',
    receive: 'in progress',
    close: 'closed',
  },
  'on hold': {
    assign: 'in progress',
    postpone: 'on hold',
    reply: 'waiting',
    receive: 'in progress',
    close: 'closed',
  },
  closed: {
    receive: 'open',
    reopen: 'in progress',
  },
};

// The words for the page, where the name of the state says too little.
const WORDS: Partial<Record<State, string>> = {
  waiting: 'waiting for the customer',
};

// In these states, the customer waits for the desk.
export const TO_ANSWER: ReadonlySet<State> = new Set(['open', 'in progress']);

// The state of a ticket, in the words of the page.
export function words(ticket: { state: State }): string {
  return WORDS[ticket.state] ?? ticket.state;
}

// Every step that this ticket can take now.
export function allowed(ticket: { state: State }): string[] {
  return Object.keys(MOVES[ticket.state]);
}

// A copy of the ticket after this step, if its state allows the step.
export function move(ticket: Ticket, step: Step): Ticket {
  const after = MOVES[ticket.state][step];
  if (after === undefined) {
    throw new DeskError(`ticket ${ticket.id} is ${words(ticket)}`);
  }
  const changed = { ...ticket, state: after };
  if (after === 'open') {
    changed.assignee = null; // nobody has an open ticket
  }
  if (ticket.state === 'closed') {
    changed.reopened = 1;
  }
  return changed;
}
