// The desk's rules, tested without a database.

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { SlaDeadline } from '../src/deadline.js';
import * as rules from '../src/rules.js';
import { State } from '../src/state.js';

const within = (priority, plan = 'basic', category = 'refund') =>
  rules.hours({ category, priority, plan });

test('a category goes to its team', () => {
  assert.equal(rules.route('payments', 'normal', []), 'Billing');
  assert.equal(rules.route('receipt', 'normal', []), 'Billing');
  assert.equal(rules.route('crash', 'normal', []), 'Technical');
  assert.equal(rules.route('startup', 'normal', []), 'Technical');
  assert.equal(rules.route('photo', 'normal', []), 'Technical');
  assert.equal(rules.route('E7', 'normal', []), 'Technical');
});

test('an unknown category goes to General', () => {
  assert.equal(rules.route('parking', 'normal', []), 'General');
});

test('an urgent ticket goes to the team on call', () => {
  assert.equal(rules.route('refund', 'urgent', []), 'On call');
});

test('a full team gets no new ticket', () => {
  const taken = Array(4).fill('Technical');
  assert.equal(rules.route('crash', 'high', taken.slice(1)), 'Technical');
  assert.equal(rules.route('crash', 'high', taken), 'General');
  assert.equal(rules.route('refund', 'high', taken), 'Billing');
});

test('when On call is full, an urgent ticket goes to General', () => {
  const taken = ['On call', 'On call'];
  assert.equal(rules.route('crash', 'urgent', taken.slice(1)), 'On call');
  assert.equal(rules.route('crash', 'urgent', taken), 'General');
});

test('priority and plan set the hours to answer', () => {
  const priorities = ['urgent', 'high', 'normal', 'low'];
  assert.deepEqual(
    priorities.map((name) => within(name)),
    [2, 8, 24, 72],
  );
  assert.deepEqual(
    priorities.map((name) => within(name, 'business')),
    [1, 4, 12, 36],
  );
});

test('a vip ticket waits one hour on every plan', () => {
  assert.equal(within('vip'), 1);
  assert.equal(within('vip', 'business'), 1);
});

test('a customer who cannot log in waits four hours at most', () => {
  assert.equal(within('low', 'basic', 'login'), 4);
  assert.equal(within('urgent', 'basic', 'password'), 2);
});

test('a crash halves the usual time on every plan', () => {
  assert.equal(within('normal', 'basic', 'crash'), 12);
  assert.equal(within('normal', 'business', 'crash'), 12);
});

test('everything inside crash halves the usual time', () => {
  assert.equal(within('high', 'basic', 'startup'), 4);
  assert.equal(within('high', 'basic', 'photo'), 4);
  assert.equal(within('high', 'basic', 'app'), 8);
});

test('every limit keeps the contract', () => {
  const priorities = ['urgent', 'high', 'normal', 'low', 'vip', 'soon'];
  const everyKind = [];
  for (const category of ['refund', 'login', 'crash', 'parking']) {
    for (const priority of priorities) {
      for (const plan of ['basic', 'business']) {
        everyKind.push(Object.freeze({ category, priority, plan }));
      }
    }
  }
  for (const limit of rules.LIMITS) {
    for (const facts of everyKind) {
      const answer = limit(facts);
      assert.ok(answer === null || answer > 0, JSON.stringify(facts));
    }
  }
});

const dueAt = (due) => ({
  deadline: new SlaDeadline(0, due),
  state: State.OPEN,
});

test('only the agent who has the ticket may see the customer', () => {
  assert.equal(rules.maySee({ assignee: 'Omar' }, 'Omar'), true);
  assert.equal(rules.maySee({ assignee: 'Omar' }, 'Mia'), false);
  assert.equal(rules.maySee({ assignee: null }, 'Mia'), false);
  assert.equal(rules.maySee({ assignee: null }, ''), false);
});

test('a ticket is late after its deadline', () => {
  assert.equal(rules.late(dueAt(1_000), 1_000), false);
  assert.equal(rules.late(dueAt(1_000), 1_001), true);
});

test('an answered or closed ticket is never late', () => {
  assert.equal(
    rules.late({ ...dueAt(1_000), state: State.WAITING }, 1_001),
    false,
  );
  assert.equal(
    rules.late({ ...dueAt(1_000), state: State.CLOSED }, 1_001),
    false,
  );
});

test('soon means within the next hour', () => {
  const deadlines = [999, 1_000, 4_600, 4_601];
  assert.deepEqual(
    deadlines.map((due) => rules.soon(dueAt(due), 1_000)),
    [false, true, true, false],
  );
});
