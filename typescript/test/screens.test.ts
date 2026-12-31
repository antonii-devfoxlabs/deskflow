// The report's words, tested without a database.

import assert from 'node:assert/strict';
import { test } from 'node:test';

import * as screens from '../src/screens.ts';

const ticket = (team: string, due: number, waiting = 0) => ({
  team,
  due,
  waiting,
  closed: 0,
});

test('the summary counts by team', () => {
  const tickets = [
    ticket('Technical', 2_000),
    ticket('Billing', 999),
    ticket('Billing', 999, 1),
  ];
  assert.deepEqual(screens.summary(tickets, 1_000).split('\n'), [
    'Open tickets',
    '  Billing: 2, late 1, soon 0',
    '  Technical: 1, late 0, soon 1',
  ]);
});
