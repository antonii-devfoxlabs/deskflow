// The table of moves, tested without a desk.

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { SlaDeadline } from '../src/deadline.ts';
import * as rules from '../src/rules.ts';
import { move, words } from '../src/state.ts';
import type { State } from '../src/state.ts';
import type { Ticket } from '../src/ticket.ts';

// The table looks at no other field of a ticket.
function ticket(state: State): Ticket {
  return {
    id: 1,
    state,
    assignee: state === 'open' ? null : 'Grace',
    reopened: 0,
    deadline: new SlaDeadline(0, 3_600),
  } as Ticket;
}

for (const state of ['open', 'in progress', 'waiting', 'closed'] as const) {
  test(`the words for the page start with the state: ${state}`, () => {
    assert.ok(words(ticket(state)).startsWith(state));
  });
}

test('only two states can be late', () => {
  const late = (['open', 'in progress', 'waiting', 'closed'] as const).filter(
    (state) => rules.late(ticket(state), 3_601),
  );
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

test('a step gives back a copy', () => {
  const old = ticket('open');
  assert.equal(move(old, 'close').state, 'closed');
  assert.equal(old.state, 'open');
});
