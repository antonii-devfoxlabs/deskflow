// The table of moves, tested without a desk.

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { SlaDeadline } from '../src/deadline.js';
import * as rules from '../src/rules.js';
import { allowed, move, MOVES, shape, State, words } from '../src/state.js';

function ticket(state) {
  return {
    id: 1,
    reopened: 0,
    deadline: new SlaDeadline(0, 3_600),
    ...shape(state, 'Grace', 'Fast Hosting'),
  };
}

for (const state of Object.values(State)) {
  test(`the words for the page start with the state: ${state}`, () => {
    assert.ok(words(ticket(state)).startsWith(state));
  });
}

const SHAPES = [
  { state: State.OPEN, assignee: null },
  { state: State.IN_PROGRESS, assignee: 'Omar' },
  { state: State.WAITING, assignee: 'Omar' },
  {
    state: State.ON_HOLD,
    assignee: 'Omar',
    company: 'Fast Hosting',
  },
  { state: State.CLOSED, assignee: 'Omar' },
];

for (const expected of SHAPES) {
  test(`a shape has only the fields of its state: ${expected.state}`, () => {
    const built = shape(expected.state, 'Omar', 'Fast Hosting');
    assert.deepEqual(built, expected);
  });
}

for (const state of [State.IN_PROGRESS, State.WAITING, State.ON_HOLD]) {
  for (const agent of [null, '']) {
    test(`${state} needs an agent, and not ${JSON.stringify(agent)}`, () => {
      assert.throws(
        () => shape(state, agent, 'Fast Hosting'),
        new RegExp(`DeskError: a ticket that is ${state} needs an agent`),
      );
    });
  }
}

for (const company of [null, '']) {
  test(`on hold needs a company, and not ${JSON.stringify(company)}`, () => {
    assert.throws(
      () => shape(State.ON_HOLD, 'Omar', company),
      /DeskError: a ticket that is on hold needs a company/,
    );
  });
}

test('a closed ticket may have no agent', () => {
  assert.equal(shape(State.CLOSED, null, null).assignee, null);
});

test('an unknown state has no shape', () => {
  assert.throws(() => shape('lost', 'Omar', null), /lost is not a state/);
});

test('only two states can be late', () => {
  const late = Object.values(State).filter((state) =>
    rules.late(ticket(state), 3_601),
  );
  assert.deepEqual(late, [State.OPEN, State.IN_PROGRESS]);
});

test('a step that is not in the row is refused', () => {
  assert.throws(
    () => move(ticket(State.OPEN), 'reply'),
    /DeskError: ticket 1 is open/,
  );
  assert.throws(
    () => move(ticket(State.WAITING), 'reopen'),
    /DeskError: ticket 1 is waiting for the customer/,
  );
  assert.throws(
    () => move(ticket(State.CLOSED), 'postpone'),
    /DeskError: ticket 1 is closed/,
  );
});

// All that a step can bring with it.
const NEWS = { assignee: 'Omar', company: 'Fast Hosting' };

const STEPS = [
  'assign',
  'postpone',
  'reply',
  'receive',
  'close',
  'reopen',
  'hold',
];

for (const state of Object.values(State)) {
  test(`a page lists exactly the steps that the desk takes: ${state}`, () => {
    const taken = STEPS.filter((step) => {
      try {
        return move(ticket(state), step, NEWS);
      } catch {
        return false;
      }
    });
    assert.deepEqual(allowed(ticket(state)), taken);
  });
}

test('a ticket can come to every state', () => {
  const found = new Set([State.OPEN]);
  // A set that grows gives its new values to the same loop.
  for (const state of found) {
    for (const after of Object.values(MOVES.get(state))) {
      found.add(after);
    }
  }
  assert.deepEqual([...found].sort(), [...MOVES.keys()].sort());
});

test('a second answer changes nothing', () => {
  const old = ticket(State.WAITING);
  assert.deepEqual(move(old, 'reply'), old);
});

test('nobody has a ticket that is open again', () => {
  const old = ticket(State.CLOSED);
  assert.deepEqual(move(old, 'receive'), {
    ...old,
    state: State.OPEN,
    assignee: null,
    reopened: 1,
  });
});

for (const step of ['assign', 'reply', 'receive', 'close']) {
  test(`the company goes when a ticket leaves on hold: ${step}`, () => {
    assert.ok(!('company' in move(ticket(State.ON_HOLD), step)));
  });
}

test('more time keeps the company', () => {
  const old = ticket(State.ON_HOLD);
  assert.deepEqual(move(old, 'postpone'), old);
});

test('a step that needs an agent is refused without one', () => {
  assert.throws(
    () => move(ticket(State.OPEN), 'assign'),
    /DeskError: a ticket that is in progress needs an agent/,
  );
});

test('a step gives back a copy', () => {
  const old = ticket(State.OPEN);
  assert.equal(move(old, 'close').state, State.CLOSED);
  assert.equal(old.state, State.OPEN);
});
