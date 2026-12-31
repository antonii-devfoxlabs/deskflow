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
import type { Call } from '../src/ticket.ts';

// Every email the desk sends in a test, oldest first.
const sent: Message[] = [];
const send = (message: Message) => sent.push(message);

const now = () => Math.floor(Date.now() / 1_000);

const folder = mkdtempSync(join(tmpdir(), 'deskflow-'));
process.env.DESKFLOW_DB = join(folder, 'test.db');
const database = storage.connect();

beforeEach(() => {
  storage.reset(database);
  sent.length = 0;
});

after(() => {
  database.close();
  rmSync(folder, { recursive: true });
});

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
  assert.equal(rules.status(desk.find(database, number)), 'open');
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
  assert.throws(() => desk.find(database, 7), /no ticket 7/);
});

test('an assigned ticket is in progress', () => {
  const number = refund();
  desk.assign(number, 'Grace', send);
  assert.equal(rules.status(desk.find(database, number)), 'in progress');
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
  assert.equal(
    rules.status(desk.find(database, number)),
    'waiting for the customer',
  );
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
  assert.equal(rules.status(desk.find(database, number)), 'closed');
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
  assert.deepEqual(screens.page(database, refund()).split('\n'), [
    'Ticket 1: Refund, please',
    '  customer  Ada',
    '  team      Billing',
    '  agent     nobody yet',
    '  answer    within 4 h',
    '  status    open',
  ]);
});

test('the report reads the open tickets and the clock', () => {
  refund();
  desk.close(refund(), send);
  // A vip ticket has one hour, so it is due soon from the start.
  desk.submit('ada@example.com', 'Refund, now', 'refund', 'vip', send);
  assert.equal(
    screens.report(database, now()),
    'Open tickets\n  Billing: 2, late 0, soon 1',
  );
});

test('an empty desk has an empty report', () => {
  assert.equal(screens.report(database, now()), 'Open tickets');
});

test('the poster lists the limits with one number', () => {
  assert.deepEqual(screens.poster().split('\n'), [
    'Answer these first',
    '  A vip ticket: 1 h',
    '  A customer who cannot log in: 4 h',
  ]);
});

const weekend: Call[] = [
  {
    email: 'ada@example.com',
    subject: 'The invoice is wrong',
    category: 'receipt',
    priority: 'normal',
  },
  {
    email: 'ben@example.com',
    subject: 'I cannot log in',
    category: 'login',
    priority: 'high',
  },
];

test('a list of calls opens a ticket for each one', () => {
  assert.deepEqual(desk.enter(weekend, send), [1, 2]);
  assert.deepEqual(
    sent.map((email) => email.to),
    ['ada@example.com', 'ben@example.com'],
  );
});

test('one wrong call on the list, and nothing is saved', () => {
  const typo = {
    email: 'bne@example.com',
    subject: 'The app is slow',
    category: 'slow',
    priority: 'normal',
  };
  assert.throws(
    () => desk.enter([...weekend, typo], send),
    /bne@example\.com/,
  );
  assert.equal(screens.report(database, now()), 'Open tickets');
  assert.deepEqual(sent, []);
});
