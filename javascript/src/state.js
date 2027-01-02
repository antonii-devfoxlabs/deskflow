// Where a ticket is, and what the desk can do with it there.

import { DeskError } from './errors.js';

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

// Where each step takes a ticket. A step that is not in the row of a state
// is refused there.
const MOVES = new Map([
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
    State.CLOSED,
    {
      receive: State.OPEN,
      reopen: State.IN_PROGRESS,
    },
  ],
]);

// The words for the page, where the name of the state says too little.
const WORDS = new Map([[State.WAITING, 'waiting for the customer']]);

// The state of a ticket, in the words of the page.
export function words(ticket) {
  return WORDS.get(ticket.state) ?? ticket.state;
}

// A copy of the ticket after this step, if its state allows the step.
export function move(ticket, step) {
  const after = MOVES.get(ticket.state)[step];
  if (after === undefined) {
    throw new DeskError(`ticket ${ticket.id} is ${words(ticket)}`);
  }
  const changed = { ...ticket, state: after };
  if (after === State.OPEN) {
    changed.assignee = null; // nobody has an open ticket
  }
  if (ticket.state === State.CLOSED) {
    changed.reopened = 1;
  }
  return changed;
}

// One state of a ticket. It has an answer for every step. A step gets the
// ticket, and gives back a changed copy. Here, every step is refused. So a
// state must allow each of its steps itself.
export class TicketState {
  needsAnswer = false;

  assign(ticket, agent) {
    throw this.#refused(ticket);
  }

  postpone(ticket, hours) {
    throw this.#refused(ticket);
  }

  reply(ticket) {
    throw this.#refused(ticket);
  }

  receive(ticket) {
    throw this.#refused(ticket);
  }

  close(ticket) {
    throw this.#refused(ticket);
  }

  reopen(ticket, agent) {
    throw this.#refused(ticket);
  }

  #refused(ticket) {
    return new DeskError(`ticket ${ticket.id} is ${this.words}`);
  }
}

// What open, in progress and waiting have in common.
class Active extends TicketState {
  assign(ticket, agent) {
    return { ...ticket, assignee: agent, state: State.IN_PROGRESS };
  }

  postpone(ticket, hours) {
    return { ...ticket, deadline: ticket.deadline.later(hours) };
  }

  close(ticket) {
    return { ...ticket, state: State.CLOSED };
  }
}

// Nobody has the ticket yet.
class Open extends Active {
  words = 'open';
  needsAnswer = true;

  receive(ticket) {
    return ticket;
  }
}

// An agent works on the ticket.
class InProgress extends Active {
  words = 'in progress';
  needsAnswer = true;

  reply(ticket) {
    return { ...ticket, state: State.WAITING };
  }

  receive(ticket) {
    return ticket;
  }
}

// The agent has answered, and now it is the customer's turn.
class Waiting extends Active {
  words = 'waiting for the customer';

  reply(ticket) {
    return ticket;
  }

  receive(ticket) {
    return { ...ticket, state: State.IN_PROGRESS };
  }
}

// The work is done. Only a new message or an agent changes that.
class Closed extends TicketState {
  words = 'closed';

  receive(ticket) {
    return { ...ticket, assignee: null, state: State.OPEN, reopened: 1 };
  }

  reopen(ticket, agent) {
    return {
      ...ticket,
      assignee: agent,
      state: State.IN_PROGRESS,
      reopened: 1,
    };
  }
}

// The objects keep nothing, so one for each state is enough.
const OBJECTS = new Map([
  [State.OPEN, new Open()],
  [State.IN_PROGRESS, new InProgress()],
  [State.WAITING, new Waiting()],
  [State.CLOSED, new Closed()],
]);

// The object that knows what this ticket allows now.
export function stateOf(ticket) {
  return OBJECTS.get(ticket.state);
}
