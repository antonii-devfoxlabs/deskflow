// Who decides, tested without a desk.

import assert from 'node:assert/strict';
import { test } from 'node:test';

import * as bosses from '../src/bosses.ts';

// Who decides about each of these amounts, if this person asks.
function decides(asks: string, ...amounts: number[]) {
  return amounts.map((euros) => bosses.approver(asks, euros));
}

test('more money needs somebody higher', () => {
  const names = ['Grace', 'Grace', 'Frida', 'Frida', 'Theo', 'Theo'];
  assert.deepEqual(decides('Grace', 1, 50, 51, 500, 501, 5_000), names);
});

test('nobody asks a person below them', () => {
  assert.deepEqual(decides('Frida', 20, 500, 501), [
    'Frida',
    'Frida',
    'Theo',
  ]);
  assert.deepEqual(decides('Theo', 20, 5_000), ['Theo', 'Theo']);
});

test('too much money is for nobody at the desk', () => {
  for (const asks of ['Grace', 'Frida', 'Theo']) {
    assert.throws(
      () => bosses.approver(asks, 5_001),
      /nobody at the desk may/,
    );
  }
});

test('the later it is, the higher it goes', () => {
  const names = [0, 1, 2, 100].map((late) => bosses.helper(late));
  assert.deepEqual(names, ['Frida', 'Frida', 'Theo', 'Theo']);
});
