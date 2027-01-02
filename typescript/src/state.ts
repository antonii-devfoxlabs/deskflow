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

// What a ticket has in each state, besides the fields of every ticket.
type Open = { state: 'open'; assignee: null };
type Taken = { state: 'in progress' | 'waiting'; assignee: string };
type OnHold = { state: 'on hold'; assignee: string; company: string };
type Closed = { state: 'closed'; assignee: string | null };

export type Shape = Open | Taken | OnHold | Closed;

// What a ticket has in this state, and nothing else.
export function shape(
  state: State,
  assignee: string | null,
  company: string | null,
): Shape {
  switch (state) {
    case 'open':
      return { state, assignee: null };
    case 'in progress':
    case 'waiting':
      return { state, assignee: needed(state, 'an agent', assignee) };
    case 'on hold':
      return {
        state,
        assignee: needed(state, 'an agent', assignee),
        company: needed(state, 'a company', company),
      };
    case 'closed':
      return { state, assignee };
  }
}

// The value, if there is one. An empty text is no value.
function needed(state: State, what: string, value: string | null): string {
  if (!value) {
    throw new DeskError(`a ticket that is ${state} needs ${what}`);
  }
  return value;
}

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

// What a step brings with it: a new agent, or a company.
type News = { assignee?: string; company?: string };

// A copy of the ticket after this step, if its state allows the step.
export function move(ticket: Ticket, step: Step, news: News = {}): Ticket {
  const after = MOVES[ticket.state][step];
  if (after === undefined) {
    throw new DeskError(`ticket ${ticket.id} is ${words(ticket)}`);
  }
  const { company: old, ...rest }: Ticket & { company?: string } = ticket;
  const agent = news.assignee ?? ticket.assignee;
  const company = news.company ?? old ?? null;
  const reopened = ticket.state === 'closed' ? 1 : ticket.reopened;
  return { ...rest, reopened, ...shape(after, agent, company) };
}
