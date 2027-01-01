// Every kind of category answers the same five questions.

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { Codes, Group, Retired, Single } from '../src/tree.ts';

const PARIS = new Group('Paris', [
  new Single('Montmartre'),
  new Single('Bercy'),
]);
const FRANCE = new Group('France', [
  PARIS,
  new Single('Lyon'),
  new Retired('Gaul'),
]);
const EUROPE = new Group('Europe', [FRANCE, new Single('Malta')]);

test('a single category has only itself', () => {
  const slow = new Single('slow');
  assert.equal(slow.has('slow'), true);
  assert.equal(slow.has('crash'), false);
  assert.equal(slow.count(), 1);
  assert.deepEqual(slow.lines(), ['slow']);
});

test('a retired category is found but not offered', () => {
  const gaul = new Retired('Gaul');
  assert.equal(gaul.has('Gaul'), true);
  assert.equal(gaul.count(), 0);
  assert.deepEqual(gaul.lines(), []);
});

test('a group has its own name and everything inside', () => {
  const names = ['Europe', 'Malta', 'France', 'Lyon', 'Gaul', 'Bercy'];
  for (const name of names) {
    assert.equal(EUROPE.has(name), true, name);
  }
});

test('a group does not have what is outside', () => {
  assert.equal(PARIS.has('Lyon'), false);
  assert.equal(PARIS.has('Europe'), false);
  assert.equal(EUROPE.has('Cairo'), false);
});

test('a group counts itself and everything inside', () => {
  assert.equal(PARIS.count(), 3);
  assert.equal(EUROPE.count(), 7);
});

test('everything inside a group stands two spaces in', () => {
  assert.deepEqual(EUROPE.lines(), [
    'Europe',
    '  France',
    '    Paris',
    '      Montmartre',
    '      Bercy',
    '    Lyon',
    '  Malta',
  ]);
});

test('an empty group has only itself', () => {
  const empty = new Group('app', []);
  assert.equal(empty.has('app'), true);
  assert.equal(empty.has('slow'), false);
  assert.equal(empty.count(), 1);
  assert.deepEqual(empty.lines(), ['app']);
});

test('codes are one line for many categories', () => {
  const codes = new Codes('E', 12);
  for (const name of ['E1', 'E9', 'E12']) {
    assert.equal(codes.has(name), true, name);
  }
  for (const name of ['E', 'E0', 'E13', 'E07', 'F1']) {
    assert.equal(codes.has(name), false, name);
  }
  assert.equal(codes.count(), 12);
  assert.deepEqual(codes.lines(), ['E1 to E12']);
});

test('the longest name is found on every level', () => {
  assert.equal(EUROPE.longest(), 'Montmartre'.length);
  assert.equal(new Retired('a long old name').longest(), 0);
  assert.equal(new Codes('E', 12).longest(), 3);
});

test('every category has a row with its tickets', () => {
  const numbers = new Map([
    ['Bercy', 2],
    ['E2', 1],
  ]);
  assert.deepEqual(PARIS.rows(numbers, 10), [
    'Paris',
    'Montmartre  0',
    'Bercy       2',
  ]);
  assert.deepEqual(new Retired('Gaul').rows(), []);
  assert.deepEqual(new Codes('E', 2).rows(numbers, 3), ['E1   0', 'E2   1']);
});

test('a group gives its own name, then the names inside it', () => {
  assert.deepEqual(
    [...EUROPE],
    ['Europe', 'France', 'Paris', 'Montmartre', 'Bercy', 'Lyon', 'Malta'],
  );
});

test('a single category gives one name, and a retired one gives none', () => {
  assert.deepEqual([...new Single('slow')], ['slow']);
  assert.deepEqual([...new Retired('Gaul')], []);
});

test('codes give every code', () => {
  assert.deepEqual([...new Codes('E', 3)], ['E1', 'E2', 'E3']);
});
