// The time the desk has for an answer, tested on its own.

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { Hours } from '../src/deadline.js';

test('a wrong number never becomes hours', () => {
  for (const count of [-2, 0, 73, 2.5, NaN]) {
    assert.throws(() => new Hours(count), /is not from 1 to 72 hours/);
  }
});

test('a right number becomes hours', () => {
  assert.deepEqual(
    [1, 72].map((count) => new Hours(count).count),
    [1, 72],
  );
});
