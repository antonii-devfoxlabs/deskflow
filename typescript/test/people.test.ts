// Who asks whom, tested without a desk.

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { PEOPLE } from '../src/people.ts';

// Who decides about each of these amounts, if this person asks.
function decides(asks: string, ...amounts: number[]) {
  return amounts.map((euros) => PEOPLE.get(asks)!.decides(euros).name);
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
      () => PEOPLE.get(asks)!.decides(5_001),
      /nobody at the desk may/,
    );
  }
});

test('the later it is, the higher it goes', () => {
  const grace = PEOPLE.get('Grace')!;
  const names = [0, 1, 2, 100].map((late) => grace.helps(late).name);
  assert.deepEqual(names, ['Frida', 'Frida', 'Theo', 'Theo']);
});

test('a late ticket never goes down', () => {
  assert.equal(PEOPLE.get('Theo')!.helps(0).name, 'Theo');
});

test('Mia asks Grace first', () => {
  const names = ['Mia', 'Grace', 'Grace', 'Frida'];
  assert.deepEqual(decides('Mia', 20, 21, 50, 51), names);
});

test('a late ticket of Mia goes past Grace', () => {
  assert.equal(PEOPLE.get('Mia')!.helps(0).name, 'Frida');
});
