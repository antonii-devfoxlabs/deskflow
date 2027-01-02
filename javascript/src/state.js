// Where a ticket is, and what the desk can do with it there.

import { DeskError } from './errors.js';

// A ticket is in exactly one of these states.
export const State = Object.freeze({
  OPEN: 'open',
  IN_PROGRESS: 'in progress',
  WAITING: 'waiting',
  ON_HOLD: 'on hold',
  CLOSED: 'closed',
});

// The state with this name. Any other text is an error.
export function readState(text) {
  if (!Object.values(State).includes(text)) {
    throw new Error(`${text} is not a state of a ticket`);
  }
  return text;
}

// Where each step takes a ticket. A step that is not in the row of a state
// is refused there.
export const MOVES = new Map([
  [
    State.OPEN,
    {
      assign: State.IN_PROGRESS,
      postpone: State.OPEN,
      receive: State.OPEN,
      close: State.CLOSED,
    },
  ],
  [
    State.IN_PROGRESS,
    {
      assign: State.IN_PROGRESS,
      postpone: State.IN_PROGRESS,
      reply: State.WAITING,
      receive: State.IN_PROGRESS,
      close: State.CLOSED,
      hold: State.ON_HOLD,
    },
  ],
  [
    State.WAITING,
    {
      assign: State.IN_PROGRESS,
      postpone: State.WAITING,
      reply: State.WAITING,
      receive: State.IN_PROGRESS,
      close: State.CLOSED,
    },
  ],
  [
    State.ON_HOLD,
    {
      assign: State.IN_PROGRESS,
      postpone: State.ON_HOLD,
      reply: State.WAITING,
      receive: State.IN_PROGRESS,
      close: State.CLOSED,
    },
  ],
  [
    State.CLOSED,
    {
      receive: State.OPEN,
      reopen: State.IN_PROGRESS,
    },
  ],
]);

// What a ticket has in this state, and nothing else.
export function shape(state, assignee, company) {
  switch (state) {
    case State.OPEN:
      return { state, assignee: null };
    case State.IN_PROGRESS:
    case State.WAITING:
      return { state, assignee: needed(state, 'an agent', assignee) };
    case State.ON_HOLD:
      return {
        state,
        assignee: needed(state, 'an agent', assignee),
        company: needed(state, 'a company', company),
      };
    case State.CLOSED:
      return { state, assignee };
    default:
      throw new Error(`${state} is not a state of a ticket`);
  }
}

// The value, if there is one. An empty text is no value.
function needed(state, what, value) {
  if (!value) {
    throw new DeskError(`a ticket that is ${state} needs ${what}`);
  }
  return value;
}

// The words for the page, where the name of the state says too little.
const WORDS = new Map([[State.WAITING, 'waiting for the customer']]);

// In these states, the customer waits for the desk.
export const TO_ANSWER = new Set([State.OPEN, State.IN_PROGRESS]);

// The state of a ticket, in the words of the page.
export function words(ticket) {
  return WORDS.get(ticket.state) ?? ticket.state;
}

// Every step that this ticket can take now.
export function allowed(ticket) {
  return Object.keys(MOVES.get(ticket.state));
}

// A copy of the ticket after this step, if its state allows the step. Some
// steps bring news with them: a new agent, or a company.
export function move(ticket, step, news = {}) {
  const after = MOVES.get(ticket.state)[step];
  if (after === undefined) {
    throw new DeskError(`ticket ${ticket.id} is ${words(ticket)}`);
  }
  const { company: old, ...rest } = ticket;
  const agent = news.assignee ?? ticket.assignee;
  const company = news.company ?? old ?? null;
  const reopened = ticket.state === State.CLOSED ? 1 : ticket.reopened;
  return { ...rest, reopened, ...shape(after, agent, company) };
}
