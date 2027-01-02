// The templates, and the copies made from them.

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { Desk } from '../src/desk.js';
import { FakeMail, MemoryCustomers, MemoryTickets } from '../src/memory.js';
import * as teams from '../src/teams.js';
import * as templates from '../src/templates.js';
import { FakeClock } from './fakes.js';

test('a copy has an address and the template still has none', () => {
  const template = templates.find('password');
  const call = templates.clone(template, 'ben@example.com');
  assert.deepEqual(
    [call.email, call.category],
    ['ben@example.com', 'password'],
  );
  assert.equal(template.email, '');
});

test('a step for one customer is in no other copy', () => {
  const template = templates.find('password');
  const ada = templates.clone(template, 'ada@example.com');
  const ben = templates.clone(template, 'ben@example.com');
  ada.steps.add('Call back in an hour');
  assert.ok([...ada.steps].includes('Call back in an hour'));
  assert.ok(![...ben.steps].includes('Call back in an hour'));
  assert.ok(![...template.steps].includes('Call back in an hour'));
});

test('every template goes to a team that knows it', () => {
  for (const { category, priority } of templates.TEMPLATES.values()) {
    const facts = { category, priority, plan: 'basic' };
    assert.notEqual(teams.route(facts, []), 'General');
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
  assert.throws(() => desk.enter([template]), /is not an email address/);
  assert.deepEqual(tickets.active(), []);
});

test('an unknown template is refused', () => {
  assert.throws(() => templates.find('pasword'), /pasword/);
});
