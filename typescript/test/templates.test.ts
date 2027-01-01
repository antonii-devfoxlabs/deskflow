// The templates, and the copies made from them.

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { Desk } from '../src/desk.ts';
import { FakeMail, MemoryCustomers, MemoryTickets } from '../src/memory.ts';
import * as rules from '../src/rules.ts';
import * as templates from '../src/templates.ts';
import { FakeClock } from './fakes.ts';

test('a copy has an address and the template still has none', () => {
  const template = templates.find('password');
  const call = templates.clone(template, 'ben@example.com');
  assert.deepEqual(
    [call.email, call.category],
    ['ben@example.com', 'password'],
  );
  assert.equal(template.email, '');
});

test('every template goes to a team that knows it', () => {
  for (const { category, priority } of templates.TEMPLATES.values()) {
    assert.notEqual(rules.route(category, priority), 'General');
  }
});

test('a template without an address opens no ticket', () => {
  const tickets = new MemoryTickets();
  const desk = new Desk(
    tickets,
    new MemoryCustomers(),
    new FakeMail().send,
    new FakeClock().read,
  );
  const template = templates.find('password');
  assert.throws(() => desk.enter([template]), /no customer/);
  assert.deepEqual(tickets.active(), []);
});

test('an unknown template is refused', () => {
  assert.throws(() => templates.find('pasword'), /pasword/);
});
