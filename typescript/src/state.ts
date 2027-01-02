// Where a ticket is, and what the desk can do with it there.

import type { Hours } from './deadline.ts';
import { DeskError } from './errors.ts';
import type { Ticket } from './ticket.ts';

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

export type Step =
  | 'assign'
  | 'postpone'
  | 'reply'
  | 'receive'
  | 'close'
  | 'reopen';

// Where each step takes a ticket. A step that is not in the row of a state
// is refused there.
const MOVES: Record<State, Partial<Record<Step, State>>> = {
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
  },
  waiting: {
    assign: 'in progress',
    postpone: 'waiting',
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

// The state of a ticket, in the words of the page.
export function words(ticket: { state: State }): string {
  return WORDS[ticket.state] ?? ticket.state;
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

// One state of a ticket. It has an answer for every step. A step gets the
// ticket, and gives back a changed copy. Here, every step is refused. So a
// state must allow each of its steps itself.
export abstract class TicketState {
  abstract readonly words: string;
  readonly needsAnswer: boolean = false;

  assign(ticket: Ticket, agent: string): Ticket {
    throw this.#refused(ticket);
  }

  postpone(ticket: Ticket, hours: Hours): Ticket {
    throw this.#refused(ticket);
  }

  reply(ticket: Ticket): Ticket {
    throw this.#refused(ticket);
  }

  receive(ticket: Ticket): Ticket {
    throw this.#refused(ticket);
  }

  close(ticket: Ticket): Ticket {
    throw this.#refused(ticket);
  }

  reopen(ticket: Ticket, agent: string): Ticket {
    throw this.#refused(ticket);
  }

  #refused(ticket: Ticket): DeskError {
    return new DeskError(`ticket ${ticket.id} is ${this.words}`);
  }
}

// What open, in progress and waiting have in common.
abstract class Active extends TicketState {
  override assign(ticket: Ticket, agent: string): Ticket {
    return { ...ticket, assignee: agent, state: 'in progress' };
  }

  override postpone(ticket: Ticket, hours: Hours): Ticket {
    return { ...ticket, deadline: ticket.deadline.later(hours) };
  }

  override close(ticket: Ticket): Ticket {
    return { ...ticket, state: 'closed' };
  }
}

// Nobody has the ticket yet.
class Open extends Active {
  override readonly words = 'open';
  override readonly needsAnswer = true;

  override receive(ticket: Ticket): Ticket {
    return ticket;
  }
}

// An agent works on the ticket.
class InProgress extends Active {
  override readonly words = 'in progress';
  override readonly needsAnswer = true;

  override reply(ticket: Ticket): Ticket {
    return { ...ticket, state: 'waiting' };
  }

  override receive(ticket: Ticket): Ticket {
    return ticket;
  }
}

// The agent has answered, and now it is the customer's turn.
class Waiting extends Active {
  override readonly words = 'waiting for the customer';

  override reply(ticket: Ticket): Ticket {
    return ticket;
  }

  override receive(ticket: Ticket): Ticket {
    return { ...ticket, state: 'in progress' };
  }
}

// The work is done. Only a new message or an agent changes that.
class Closed extends TicketState {
  override readonly words = 'closed';

  override receive(ticket: Ticket): Ticket {
    return { ...ticket, assignee: null, state: 'open', reopened: 1 };
  }

  override reopen(ticket: Ticket, agent: string): Ticket {
    return {
      ...ticket,
      assignee: agent,
      state: 'in progress',
      reopened: 1,
    };
  }
}

// The objects keep nothing, so one for each state is enough.
const OBJECTS: Record<State, TicketState> = {
  open: new Open(),
  'in progress': new InProgress(),
  waiting: new Waiting(),
  closed: new Closed(),
};

// The object that knows what this ticket allows now.
export function stateOf(ticket: { state: State }): TicketState {
  return OBJECTS[ticket.state];
}
