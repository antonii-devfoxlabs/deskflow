// The time the desk has for an answer, tested on its own.

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { Hours, SlaDeadline } from '../src/deadline.js';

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

test('an answer is never due before the ticket came', () => {
  for (const due of [1_000, 999, 2_000.5, NaN]) {
    assert.throws(() => new SlaDeadline(1_000, due), /is not after 1000/);
  }
});

test('a new ticket gets its first deadline', () => {
  const first = SlaDeadline.first(1_000, new Hours(1));
  assert.deepEqual(first, new SlaDeadline(1_000, 4_600));
});

test('a later deadline is a new one', () => {
  const first = new SlaDeadline(1_000, 4_600);
  assert.deepEqual(first.later(new Hours(2)), new SlaDeadline(1_000, 11_800));
  assert.equal(first.due, 4_600);
});

test('a deadline counts only full hours', () => {
  assert.equal(new SlaDeadline(1_000, 8_199).hours(), 1);
});

test('hours are read with their unit', () => {
  assert.equal(Hours.read('3h').count, 3);
  for (const text of ['3', 'h', '2.5h', '3h ', '3 h', '24m']) {
    assert.throws(() => Hours.read(text), /is not a text such as 3h/);
  }
});

test('a typed minus never becomes hours', () => {
  assert.throws(() => Hours.read('-2h'), /-2 is not from 1 to 72 hours/);
});

test('an overdue ticket counts only full hours', () => {
  const deadline = new SlaDeadline(1_000, 4_600);
  const overs = [4_601, 8_199, 8_200].map((now) => deadline.over(now));
  assert.deepEqual(overs, [0, 0, 1]);
});
