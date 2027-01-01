// The questions about a category, asked at every level.

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { count, type Group, has } from '../src/categories.ts';

const PARIS: Group = { name: 'Paris', inside: ['Montmartre', 'Bercy'] };
const FRANCE: Group = { name: 'France', inside: [PARIS, 'Lyon'] };
const EUROPE: Group = { name: 'Europe', inside: [FRANCE, 'Malta'] };

test('a name has only itself', () => {
  assert.equal(has('slow', 'slow'), true);
  assert.equal(has('slow', 'crash'), false);
});

test('a group has its own name and everything inside', () => {
  const names = ['Europe', 'Malta', 'France', 'Lyon', 'Paris', 'Bercy'];
  for (const name of names) {
    assert.equal(has(EUROPE, name), true, name);
  }
});

test('a group does not have what is outside', () => {
  assert.equal(has(PARIS, 'Lyon'), false);
  assert.equal(has(PARIS, 'Europe'), false);
  assert.equal(has(EUROPE, 'Cairo'), false);
});

test('an empty group has its own name', () => {
  assert.equal(has({ name: 'app', inside: [] }, 'app'), true);
  assert.equal(has({ name: 'app', inside: [] }, 'slow'), false);
});

test('a group counts itself and everything inside', () => {
  assert.equal(count('slow'), 1);
  assert.equal(count(EUROPE), 7);
});
