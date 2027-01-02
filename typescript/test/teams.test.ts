// Which team takes a new ticket, tested without a database.

import assert from 'node:assert/strict';
import { test } from 'node:test';

import * as categories from '../src/categories.ts';
import * as teams from '../src/teams.ts';

// The names of all the teams that can take this ticket.
function yes(category: string, priority: string, taken: string[]) {
  const facts = { category, priority, plan: 'basic' };
  return teams.CHAIN.filter((team) => team.canTake(facts, taken)).map(
    (team) => team.name,
  );
}

// The name of the team that gets this ticket.
function first(category: string, priority: string, taken: string[]) {
  return teams.route({ category, priority, plan: 'basic' }, taken);
}

test('a team can take what it is for', () => {
  assert.deepEqual(yes('refund', 'normal', []), ['Billing', 'General']);
  assert.deepEqual(yes('crash', 'normal', []), ['Technical', 'General']);
  assert.deepEqual(yes('parking', 'normal', []), ['General']);
});

test('an urgent ticket is for two teams and General', () => {
  assert.deepEqual(yes('crash', 'urgent', []), [
    'On call',
    'Technical',
    'General',
  ]);
});

test('a full team says no', () => {
  const taken = Array(4).fill('Technical');
  assert.deepEqual(yes('crash', 'normal', taken.slice(1)), [
    'Technical',
    'General',
  ]);
  assert.deepEqual(yes('crash', 'normal', taken), ['General']);
});

test('General is never full', () => {
  const taken = Array(1_000).fill('General');
  assert.deepEqual(yes('parking', 'low', taken), ['General']);
});

test('every team with categories is on the chain', () => {
  const names = teams.CHAIN.map((team) => team.name);
  assert.deepEqual(
    Object.keys(categories.TEAMS).filter((name) => !names.includes(name)),
    [],
  );
});

test('a category goes to its team', () => {
  assert.equal(first('payments', 'normal', []), 'Billing');
  assert.equal(first('receipt', 'normal', []), 'Billing');
  assert.equal(first('crash', 'normal', []), 'Technical');
  assert.equal(first('startup', 'normal', []), 'Technical');
  assert.equal(first('photo', 'normal', []), 'Technical');
  assert.equal(first('E7', 'normal', []), 'Technical');
});

test('an unknown category goes to General', () => {
  assert.equal(first('parking', 'normal', []), 'General');
});

test('an urgent ticket goes to the team on call', () => {
  assert.equal(first('refund', 'urgent', []), 'On call');
});

test('a ticket that a full team knows goes to General', () => {
  const taken = Array(4).fill('Technical');
  assert.equal(first('crash', 'high', taken.slice(1)), 'Technical');
  assert.equal(first('crash', 'high', taken), 'General');
  assert.equal(first('refund', 'high', taken), 'Billing');
});

test('an urgent ticket goes on to a team that knows it', () => {
  const taken = ['On call', 'On call'];
  assert.equal(first('crash', 'urgent', taken.slice(1)), 'On call');
  assert.equal(first('crash', 'urgent', taken), 'Technical');
  assert.equal(first('refund', 'urgent', taken), 'Billing');
  assert.equal(first('parking', 'urgent', taken), 'General');
});

test('Helpers take a password ticket when Technical is full', () => {
  const technical = Array(4).fill('Technical');
  const helpers = Array(3).fill('Helpers');
  const both = [...technical, ...helpers];
  assert.equal(first('password', 'high', technical.slice(1)), 'Technical');
  assert.equal(first('password', 'high', technical), 'Helpers');
  assert.equal(first('crash', 'high', technical), 'General');
  assert.equal(first('password', 'high', both), 'General');
});
