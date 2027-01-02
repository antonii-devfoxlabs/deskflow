// Each state answers for itself, tested without a desk.

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { Hours, SlaDeadline } from '../src/deadline.js';
import { move, State, stateOf, TicketState, words } from '../src/state.js';

function ticket(state) {
  return { id: 1, state, deadline: new SlaDeadline(0, 3_600) };
}

for (const state of Object.values(State)) {
  test(`the state ${state} has an object`, () => {
    assert.ok(stateOf(ticket(state)).words.startsWith(state));
  });
}

test('only two states need an answer', () => {
  const need = Object.values(State).filter(
    (state) => stateOf(ticket(state)).needsAnswer,
  );
  assert.deepEqual(need, [State.OPEN, State.IN_PROGRESS]);
});

test('a state refuses every step that it does not allow', () => {
  class Lost extends TicketState {
    words = 'lost';
  }
  const lost = new Lost();
  const old = ticket(State.OPEN);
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

for (const state of [State.OPEN, State.IN_PROGRESS, State.WAITING]) {
  test(`more time leaves a ticket ${state}`, () => {
    const old = ticket(state);
    assert.deepEqual(stateOf(old).postpone(old, new Hours(2)), {
      ...old,
      deadline: new SlaDeadline(0, 3 * 3_600),
    });
  });
}

test('a closed ticket gets no more time', () => {
  const old = ticket(State.CLOSED);
  assert.throws(
    () => stateOf(old).postpone(old, new Hours(2)),
    /ticket 1 is closed/,
  );
});

const old = {
  assign: (ticket) => stateOf(ticket).assign(ticket, 'Grace'),
  postpone: (ticket) => stateOf(ticket).postpone(ticket, new Hours(2)),
  reply: (ticket) => stateOf(ticket).reply(ticket),
  receive: (ticket) => stateOf(ticket).receive(ticket),
  close: (ticket) => stateOf(ticket).close(ticket),
  reopen: (ticket) => stateOf(ticket).reopen(ticket, 'Grace'),
};

// The new state and if the ticket came back, or the words of the no.
function result(step) {
  try {
    const { state, reopened } = step();
    return { state, reopened };
  } catch (error) {
    return String(error);
  }
}

for (const state of Object.values(State)) {
  for (const step of Object.keys(old)) {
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
  const old = ticket(State.WAITING);
  assert.deepEqual(stateOf(old).reply(old), old);
});

test('a step gives back a copy', () => {
  const old = ticket(State.OPEN);
  assert.equal(stateOf(old).close(old).state, State.CLOSED);
  assert.equal(old.state, State.OPEN);
});
