// The guard in front of any object, tested on two parts in memory.

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { guard, NotOpen } from '../src/guard.ts';
import { MemoryCustomers, MemoryTickets } from '../src/memory.ts';

test('an open name goes to the real object', () => {
  const guarded = guard(new MemoryCustomers(), ['get']);
  assert.equal(guarded.get('ada@example.com')?.name, 'Ada');
});

test('every other name is refused', () => {
  const guarded = guard(new MemoryTickets(), ['get']);
  for (const name of ['active', 'add', 'save', 'remove', 'clear'] as const) {
    assert.throws(
      () => guarded[name],
      new NotOpen(`${name} is not open here`),
    );
  }
});
