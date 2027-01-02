// Who hears of a late ticket, tested without a desk.

import assert from 'node:assert/strict';
import { test } from 'node:test';

import * as bosses from '../src/bosses.js';

test('the later it is, the higher it goes', () => {
  const names = [0, 1, 2, 100].map((late) => bosses.helper(late));
  assert.deepEqual(names, ['Frida', 'Frida', 'Theo', 'Theo']);
});
