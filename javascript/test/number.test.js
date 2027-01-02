// The number of a ticket, tested on its own.

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { TicketId } from '../src/number.js';

test('a wrong number never becomes the number of a ticket', () => {
  for (const number of [0, -2, 1.5, NaN]) {
    assert.throws(() => new TicketId(number), /is not the number/);
  }
});

test('a right number becomes the number of a ticket', () => {
  assert.equal(new TicketId(2).number, 2);
});

test('two with the same number are equal', () => {
  assert.equal(new TicketId(2).equals(new TicketId(2)), true);
  assert.equal(new TicketId(2).equals(new TicketId(3)), false);
});

test('the number is read from a text', () => {
  assert.equal(TicketId.read('24').number, 24);
  for (const text of ['24h', '-2', '2.5', '', '0']) {
    assert.throws(() => TicketId.read(text), /is not the number/);
  }
});
