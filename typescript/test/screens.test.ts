// The report's words, tested without a database.

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { SlaDeadline } from '../src/deadline.ts';
import * as screens from '../src/screens.ts';
import type { State } from '../src/state.ts';

const ticket = (team: string, due: number, state: State = 'open') => ({
  team,
  deadline: new SlaDeadline(0, due),
  state,
});

test('the summary counts by team', () => {
  const tickets = [
    ticket('Technical', 2_000),
    ticket('Billing', 999),
    ticket('Billing', 999, 'waiting'),
  ];
  assert.deepEqual(screens.summary(tickets, 1_000).split('\n'), [
    'Open tickets',
    '  Billing: 2, late 1, soon 0',
    '  Technical: 1, late 0, soon 1',
  ]);
});

test('an agent reads every category under its team', () => {
  const lines = screens.choices().split('\n');
  const from = lines.indexOf('  Technical: 19');
  assert.deepEqual(lines.slice(0, 4), [
    'Categories',
    '  Billing: 5',
    '    payments',
    '      refund',
  ]);
  assert.deepEqual(lines.slice(from + 4, from + 7), [
    '    app',
    '      crash',
    '        startup',
  ]);
});

test('an agent does not read a retired category', () => {
  assert.equal(screens.choices().includes('receipt'), false);
});

test('the overview has the tickets of every category', () => {
  const tickets = [{ category: 'slow' }, { category: 'slow' }];
  const lines = screens.overview(tickets).split('\n');
  assert.deepEqual(lines.slice(0, 2), [
    'Open tickets by category',
    '  Billing',
  ]);
  assert.ok(lines.includes('    slow      2'));
  assert.ok(lines.includes('    login     0'));
});

test('the overview counts a ticket with the name of a group', () => {
  const lines = screens.overview([{ category: 'crash' }]).split('\n');
  assert.ok(lines.includes('    crash     1'));
});

test('the overview ends with the crashes that have no ticket', () => {
  const tickets = ['crash', 'photo', 'slow'].map((category) => ({
    category,
  }));
  const last = screens.overview(tickets).split('\n').at(-1);
  assert.equal(last, '  Crashes without a ticket: startup, upload, video');
});
