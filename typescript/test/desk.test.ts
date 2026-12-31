// The desk, tested through a real database in a temporary folder.

import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, beforeEach, test } from 'node:test';

import * as desk from '../src/desk.ts';
import type { Message } from '../src/emails.ts';
import * as rules from '../src/rules.ts';
import * as screens from '../src/screens.ts';
import * as storage from '../src/storage.ts';

// Every email the desk sends in a test, oldest first.
const sent: Message[] = [];
const send = (message: Message) => sent.push(message);

const folder = mkdtempSync(join(tmpdir(), 'deskflow-'));
process.env.DESKFLOW_DB = join(folder, 'test.db');

beforeEach(() => {
  storage.reset();
  sent.length = 0;
});

after(() => rmSync(folder, { recursive: true }));

function refund(): number {
  return desk.submit(
    'ada@example.com',
    'Refund, please',
    'refund',
    'high',
    send,
  );
}

test('a new ticket is open and its customer gets an email', () => {
  const number = refund();
  assert.equal(rules.status(desk.find(number)), 'open');
  assert.deepEqual(
    sent.map((email) => [email.to, email.subject]),
    [['ada@example.com', 'Ticket 1: Refund, please']],
  );
});

test('an unknown address cannot open a ticket', () => {
  assert.throws(
    () => desk.submit('nobody@example.com', 'Hello', 'login', 'low', send),
    /nobody@example\.com/,
  );
  assert.deepEqual(sent, []);
});

test('a missing ticket is refused', () => {
  assert.throws(() => desk.find(7), /no ticket 7/);
});

test('an assigned ticket is in progress', () => {
  const number = refund();
  desk.assign(number, 'Grace', send);
  assert.equal(rules.status(desk.find(number)), 'in progress');
  assert.equal(sent.at(-1)?.to, 'grace@example.com');
});

test('only an agent can take a ticket', () => {
  const number = refund();
  assert.throws(() => desk.assign(number, 'Zoe', send), /Zoe/);
});

test('a reply waits for the customer', () => {
  const number = refund();
  desk.assign(number, 'Grace', send);
  desk.reply(number, 'It is on its way.', send);
  assert.equal(rules.status(desk.find(number)), 'waiting for the customer');
  assert.equal(sent.at(-1)?.to, 'ada@example.com');
  assert.match(sent.at(-1)?.body ?? '', /^It is on its way\.\n\nGrace\n/);
});

test('a ticket nobody has cannot be answered', () => {
  const number = refund();
  assert.throws(
    () => desk.reply(number, 'It is on its way.', send),
    /nobody has ticket 1/,
  );
});

test('closing tells the customer and the agent', () => {
  const number = refund();
  desk.assign(number, 'Grace', send);
  sent.length = 0;
  desk.close(number, send);
  assert.equal(rules.status(desk.find(number)), 'closed');
  assert.deepEqual(
    sent.map((email) => email.to),
    ['ada@example.com', 'grace@example.com'],
  );
});

test('every email ends with the address', () => {
  const number = refund();
  desk.assign(number, 'Grace', send);
  desk.reply(number, 'It is on its way.', send);
  desk.close(number, send);
  assert.equal(sent.length, 5);
  for (const email of sent) {
    assert.match(email.body, /\n\nDeskflow Ltd, 5 Mill Road, Leeds$/);
  }
});

test('a page shows a ticket nobody has', () => {
  assert.deepEqual(screens.page(refund()).split('\n'), [
    'Ticket 1: Refund, please',
    '  customer  Ada',
    '  team      Billing',
    '  agent     nobody yet',
    '  answer    within 4 h',
    '  status    open',
  ]);
});

test('the report counts open and late tickets', () => {
  refund();
  const answered = refund();
  desk.assign(answered, 'Grace', send);
  desk.reply(answered, 'It is on its way.', send);
  desk.close(refund(), send);
  // The desk reads the real clock, so late tickets are made by hand.
  using database = storage.connect();
  database.exec('UPDATE tickets SET due = 0');
  assert.equal(screens.report(), 'Open tickets\n  Billing: 2, late 1');
});

test('an empty desk has an empty report', () => {
  assert.equal(screens.report(), 'Open tickets');
});

test('the poster lists the limits with one number', () => {
  assert.deepEqual(screens.poster().split('\n'), [
    'Answer these first',
    '  A vip ticket: 1 h',
    '  A customer who cannot log in: 4 h',
  ]);
});
