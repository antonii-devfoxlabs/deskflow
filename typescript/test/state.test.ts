// The table of moves, tested without a desk.

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { SlaDeadline } from '../src/deadline.ts';
import * as rules from '../src/rules.ts';
import { allowed, move, MOVES, shape, words } from '../src/state.ts';
import type { State } from '../src/state.ts';
import type { Ticket } from '../src/ticket.ts';

// The table looks at no other field of a ticket.
function ticket(state: State): Ticket {
  return {
    id: 1,
    reopened: 0,
    deadline: new SlaDeadline(0, 3_600),
    ...shape(state, 'Grace', 'Fast Hosting'),
  } as Ticket;
}

for (const state of [
  'open',
  'in progress',
  'waiting',
  'on hold',
  'closed',
] as const) {
  test(`the words for the page start with the state: ${state}`, () => {
    assert.ok(words(ticket(state)).startsWith(state));
  });
}

const SHAPES = [
  { state: 'open', assignee: null },
  { state: 'in progress', assignee: 'Omar' },
  { state: 'waiting', assignee: 'Omar' },
  {
    state: 'on hold',
    assignee: 'Omar',
    company: 'Fast Hosting',
  },
  { state: 'closed', assignee: 'Omar' },
] as const;

for (const expected of SHAPES) {
  test(`a shape has only the fields of its state: ${expected.state}`, () => {
    const built = shape(expected.state, 'Omar', 'Fast Hosting');
    assert.deepEqual(built, expected);
  });
}

for (const state of ['in progress', 'waiting', 'on hold'] as const) {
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
      () => shape('on hold', 'Omar', company),
      /DeskError: a ticket that is on hold needs a company/,
    );
  });
}

test('a closed ticket may have no agent', () => {
  assert.equal(shape('closed', null, null).assignee, null);
});

test('only two states can be late', () => {
  const late = (
    ['open', 'in progress', 'waiting', 'on hold', 'closed'] as const
  ).filter((state) => rules.late(ticket(state), 3_601));
  assert.deepEqual(late, ['open', 'in progress']);
});

test('a step that is not in the row is refused', () => {
  assert.throws(
    () => move(ticket('open'), 'reply'),
    /DeskError: ticket 1 is open/,
  );
  assert.throws(
    () => move(ticket('waiting'), 'reopen'),
    /DeskError: ticket 1 is waiting for the customer/,
  );
  assert.throws(
    () => move(ticket('closed'), 'postpone'),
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
] as const;

for (const state of [
  'open',
  'in progress',
  'waiting',
  'on hold',
  'closed',
] as const) {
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
  const found = new Set<State>(['open']);
  // A set that grows gives its new values to the same loop.
  for (const state of found) {
    for (const after of Object.values(MOVES[state])) {
      found.add(after);
    }
  }
  assert.deepEqual([...found].sort(), Object.keys(MOVES).sort());
});

test('a second answer changes nothing', () => {
  const old = ticket('waiting');
  assert.deepEqual(move(old, 'reply'), old);
});

test('nobody has a ticket that is open again', () => {
  const old = ticket('closed');
  assert.deepEqual(move(old, 'receive'), {
    ...old,
    state: 'open',
    assignee: null,
    reopened: 1,
  });
});

for (const step of ['assign', 'reply', 'receive', 'close'] as const) {
  test(`the company goes when a ticket leaves on hold: ${step}`, () => {
    assert.ok(!('company' in move(ticket('on hold'), step)));
  });
}

test('more time keeps the company', () => {
  const old = ticket('on hold');
  assert.deepEqual(move(old, 'postpone'), old);
});

test('a step that needs an agent is refused without one', () => {
  assert.throws(
    () => move(ticket('open'), 'assign'),
    /DeskError: a ticket that is in progress needs an agent/,
  );
});

test('a step gives back a copy', () => {
  const old = ticket('open');
  assert.equal(move(old, 'close').state, 'closed');
  assert.equal(old.state, 'open');
});
