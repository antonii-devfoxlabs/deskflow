// The checklist, and the copies that it makes of itself.

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { Checklist } from '../src/checklist.ts';

test('a step is on the list only once', () => {
  const steps = new Checklist(['Say hello', 'Ask for the name']);
  steps.add('Say hello');
  assert.deepEqual([...steps], ['Say hello', 'Ask for the name']);
});

test('a clone has the steps and the rule', () => {
  const copy = new Checklist(['Say hello', 'Ask for the name']).clone();
  copy.add('Say hello');
  assert.deepEqual([...copy], ['Say hello', 'Ask for the name']);
});

test('a step for the clone is not in the original', () => {
  const original = new Checklist(['Say hello']);
  original.clone().add('Ask for the name');
  assert.deepEqual([...original], ['Say hello']);
});

test('a checklist keeps a list of its own', () => {
  const given = ['Say hello'];
  const steps = new Checklist(given);
  given.push('Ask for the name');
  assert.deepEqual([...steps], ['Say hello']);
});
