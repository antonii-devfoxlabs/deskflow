// Each state answers for itself, tested without a desk.

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { Hours, SlaDeadline } from '../src/deadline.ts';
import { move, stateOf, TicketState, words } from '../src/state.ts';
import type { State, Step } from '../src/state.ts';
import type { Ticket } from '../src/ticket.ts';

// The steps look at no other field of a ticket.
function ticket(state: State): Ticket {
  const deadline = new SlaDeadline(0, 3_600);
  return { id: 1, state, deadline } as Ticket;
}

for (const state of ['open', 'in progress', 'waiting', 'closed'] as const) {
  test(`the state ${state} has an object`, () => {
    assert.ok(stateOf(ticket(state)).words.startsWith(state));
  });
}

test('only two states need an answer', () => {
  const need = (['open', 'in progress', 'waiting', 'closed'] as const).filter(
    (state) => stateOf(ticket(state)).needsAnswer,
  );
  assert.deepEqual(need, ['open', 'in progress']);
});

test('a state refuses every step that it does not allow', () => {
  class Lost extends TicketState {
    override readonly words = 'lost';
  }
  const lost = new Lost();
  const old = ticket('open');
  for (const step of [
    () => lost.assign(old, 'Grace'),
    () => lost.postpone(old, new Hours(1)),
    () => lost.reply(old),
    () => lost.receive(old),
    () => lost.close(old),
    () => lost.reopen(old, 'Grace'),
  ]) {
    assert.throws(step, /DeskError: ticket 1 is lost/);
  }
});

for (const state of ['open', 'in progress', 'waiting'] as const) {
  test(`more time leaves a ticket ${state}`, () => {
    const old = ticket(state);
    assert.deepEqual(stateOf(old).postpone(old, new Hours(2)), {
      ...old,
      deadline: new SlaDeadline(0, 3 * 3_600),
    });
  });
}

test('a closed ticket gets no more time', () => {
  const old = ticket('closed');
  assert.throws(
    () => stateOf(old).postpone(old, new Hours(2)),
    /ticket 1 is closed/,
  );
});

const old: Record<Step, (ticket: Ticket) => Ticket> = {
  assign: (ticket) => stateOf(ticket).assign(ticket, 'Grace'),
  postpone: (ticket) => stateOf(ticket).postpone(ticket, new Hours(2)),
  reply: (ticket) => stateOf(ticket).reply(ticket),
  receive: (ticket) => stateOf(ticket).receive(ticket),
  close: (ticket) => stateOf(ticket).close(ticket),
  reopen: (ticket) => stateOf(ticket).reopen(ticket, 'Grace'),
};

// The new state and if the ticket came back, or the words of the no.
function result(step: () => Ticket): unknown {
  try {
    const { state, reopened } = step();
    return { state, reopened };
  } catch (error) {
    return String(error);
  }
}

for (const state of ['open', 'in progress', 'waiting', 'closed'] as const) {
  for (const step of Object.keys(old) as Step[]) {
    test(`the table and the object say the same: ${state}, ${step}`, () => {
      const before = { ...ticket(state), reopened: 0 };
      assert.deepEqual(
        result(() => move(before, step)),
        result(() => old[step](before)),
      );
      assert.equal(words(before), stateOf(before).words);
    });
  }
}

test('a second answer changes nothing', () => {
  const old = ticket('waiting');
  assert.deepEqual(stateOf(old).reply(old), old);
});

test('a step gives back a copy', () => {
  const old = ticket('open');
  assert.equal(stateOf(old).close(old).state, 'closed');
  assert.equal(old.state, 'open');
});
