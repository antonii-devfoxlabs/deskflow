// What every team answers about a ticket, tested without a database.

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
