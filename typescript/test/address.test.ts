// The address of a person, tested on its own.

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { Email } from '../src/address.ts';

test('a wrong text never becomes an address', () => {
  const wrong = [
    'cleo.example.com',
    'Cleo',
    'cleo@',
    '@example.com',
    '',
    'cleo@home@example.com',
    'cleo @example.com',
  ];
  for (const text of wrong) {
    assert.throws(() => new Email(text), /is not an email address/);
  }
});

test('a right text becomes an address', () => {
  assert.equal(new Email('cleo@example.com').text, 'cleo@example.com');
});

test('a hidden address keeps its first letter', () => {
  const email = new Email('cleo@example.com');
  assert.equal(email.hidden(), 'c***@example.com');
  assert.equal(email.text, 'cleo@example.com');
});

test('nobody can change an address', () => {
  const email = new Email('cleo@example.com');
  const open = email as { text: string };
  assert.throws(() => {
    open.text = 'ben@example.com';
  }, TypeError);
  assert.equal(email.text, 'cleo@example.com');
});

test('two with the same text are equal', () => {
  const cleo = new Email('cleo@example.com');
  assert.equal(cleo.equals(new Email('cleo@example.com')), true);
  assert.equal(cleo.equals(new Email('ben@example.com')), false);
});

test('a capital letter makes no other address', () => {
  const loud = new Email('Cleo@Example.com');
  assert.equal(loud.equals(new Email('cleo@example.com')), true);
  assert.equal(loud.text, 'cleo@example.com');
});
