// The address of a person, tested on its own.

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { Email } from '../src/address.ts';

test('an address is checked when it is made', () => {
  assert.equal(new Email('cleo@example.com').text, 'cleo@example.com');
  assert.throws(() => new Email('cleo.example.com'), {
    message: 'cleo.example.com is not an email address',
  });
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
