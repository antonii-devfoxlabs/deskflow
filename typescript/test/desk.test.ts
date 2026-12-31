// The desk, tested through a real database in a temporary folder.

import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, beforeEach, test } from 'node:test';

import * as desk from '../src/desk.ts';
import { outbox } from '../src/vendor/mailer.ts';

const folder = mkdtempSync(join(tmpdir(), 'deskflow-'));
process.env['DESKFLOW_DB'] = join(folder, 'test.db');

beforeEach(() => {
  desk.reset();
  outbox.length = 0;
});

after(() => rmSync(folder, { recursive: true }));

function refund(): number {
  return desk.submit('ada@example.com', 'Refund, please', 'refund', 'high');
}

test('a category goes to its team', () => {
  assert.equal(desk.route('payments', 'normal'), 'Billing');
  assert.equal(desk.route('crash', 'normal'), 'Technical');
});

test('an unknown category goes to General', () => {
  assert.equal(desk.route('parking', 'normal'), 'General');
});

test('an urgent ticket goes to the team on call', () => {
  assert.equal(desk.route('refund', 'urgent'), 'On call');
});

test('priority and plan set the hours to answer', () => {
  const priorities = ['urgent', 'high', 'normal', 'low'];
  assert.deepEqual(
    priorities.map((name) => desk.hours(name, 'basic')),
    [2, 8, 24, 72],
  );
  assert.deepEqual(
    priorities.map((name) => desk.hours(name, 'business')),
    [1, 4, 12, 36],
  );
});

test('a new ticket is open and its customer gets an email', () => {
  const number = refund();
  assert.equal(desk.status(desk.find(number)), 'open');
  assert.deepEqual(
    outbox.map((email) => [email.to, email.subject]),
    [['ada@example.com', 'Ticket 1: Refund, please']],
  );
});

test('an unknown address cannot open a ticket', () => {
  assert.throws(
    () => desk.submit('nobody@example.com', 'Hello', 'login', 'low'),
    /nobody@example\.com/,
  );
  assert.deepEqual(outbox, []);
});

test('a missing ticket is refused', () => {
  assert.throws(() => desk.find(7), /no ticket 7/);
});

test('an assigned ticket is in progress', () => {
  const number = refund();
  desk.assign(number, 'Grace');
  assert.equal(desk.status(desk.find(number)), 'in progress');
  assert.equal(outbox.at(-1)?.to, 'grace@example.com');
});

test('only an agent can take a ticket', () => {
  const number = refund();
  assert.throws(() => desk.assign(number, 'Zoe'), /Zoe/);
});

test('a reply waits for the customer', () => {
  const number = refund();
  desk.assign(number, 'Grace');
  desk.reply(number, 'It is on its way.');
  assert.equal(desk.status(desk.find(number)), 'waiting for the customer');
  assert.equal(outbox.at(-1)?.to, 'ada@example.com');
  assert.equal(outbox.at(-1)?.body, 'It is on its way.\n\nGrace');
});

test('a ticket nobody has cannot be answered', () => {
  const number = refund();
  assert.throws(
    () => desk.reply(number, 'It is on its way.'),
    /nobody has ticket 1/,
  );
});

test('closing tells the customer and the agent', () => {
  const number = refund();
  desk.assign(number, 'Grace');
  outbox.length = 0;
  desk.close(number);
  assert.equal(desk.status(desk.find(number)), 'closed');
  assert.deepEqual(
    outbox.map((email) => email.to),
    ['ada@example.com', 'grace@example.com'],
  );
});

test('a page shows a ticket nobody has', () => {
  assert.deepEqual(desk.page(refund()).split('\n'), [
    'Ticket 1: Refund, please',
    '  customer  Ada',
    '  team      Billing',
    '  agent     nobody yet',
    '  answer    within 4 hours',
    '  status    open',
  ]);
});

test('the report counts open and late tickets', () => {
  refund();
  const answered = refund();
  desk.assign(answered, 'Grace');
  desk.reply(answered, 'It is on its way.');
  desk.close(refund());
  // The desk reads the real clock, so late tickets are made by hand.
  using database = desk.connect();
  database.exec('UPDATE tickets SET due = 0');
  assert.equal(desk.report(), 'Open tickets\n  Billing: 2, late 1');
});

test('an empty desk has an empty report', () => {
  assert.equal(desk.report(), 'Open tickets');
});
