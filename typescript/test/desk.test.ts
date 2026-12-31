// The desk, tested through a real database, kept in memory.

import assert from 'node:assert/strict';
import { after, beforeEach, test } from 'node:test';

import { Desk, find } from '../src/desk.ts';
import type { Message } from '../src/emails.ts';
import * as rules from '../src/rules.ts';
import * as screens from '../src/screens.ts';
import * as storage from '../src/storage.ts';
import type { Call } from '../src/ticket.ts';

// Every email the desk sends in a test, oldest first.
const sent: Message[] = [];
const send = (message: Message) => sent.push(message);

// The time at the desk in every test, in seconds since 1970.
const NOW = 1_800_000_000;

process.env.DESKFLOW_DB = ':memory:';
const database = storage.connect();
const desk = new Desk(database, send, () => NOW);

beforeEach(() => {
  storage.reset(database);
  sent.length = 0;
});

after(() => database.close());

function refund(desk: Desk): number {
  return desk.submit('ada@example.com', 'Refund, please', 'refund', 'high');
}

test('a new ticket is open and its customer gets an email', () => {
  const number = refund(desk);
  assert.equal(rules.status(find(database, number)), 'open');
  assert.deepEqual(
    sent.map((email) => [email.to, email.subject]),
    [['ada@example.com', 'Ticket 1: Refund, please']],
  );
});

test('an unknown address cannot open a ticket', () => {
  assert.throws(
    () => desk.submit('nobody@example.com', 'Hello', 'login', 'low'),
    /nobody@example\.com/,
  );
  assert.deepEqual(sent, []);
});

test('a missing ticket is refused', () => {
  assert.throws(() => find(database, 7), /no ticket 7/);
});

test('an assigned ticket is in progress', () => {
  const number = refund(desk);
  desk.assign(number, 'Grace');
  assert.equal(rules.status(find(database, number)), 'in progress');
  assert.equal(sent.at(-1)?.to, 'grace@example.com');
});

test('only an agent can take a ticket', () => {
  const number = refund(desk);
  assert.throws(() => desk.assign(number, 'Zoe'), /Zoe/);
});

test('a reply waits for the customer', () => {
  const number = refund(desk);
  desk.assign(number, 'Grace');
  desk.reply(number, 'It is on its way.');
  assert.equal(
    rules.status(find(database, number)),
    'waiting for the customer',
  );
  assert.equal(sent.at(-1)?.to, 'ada@example.com');
  assert.match(sent.at(-1)?.body ?? '', /^It is on its way\.\n\nGrace\n/);
});

test('a ticket nobody has cannot be answered', () => {
  const number = refund(desk);
  assert.throws(
    () => desk.reply(number, 'It is on its way.'),
    /nobody has ticket 1/,
  );
});

test('closing tells the customer and the agent', () => {
  const number = refund(desk);
  desk.assign(number, 'Grace');
  sent.length = 0;
  desk.close(number);
  assert.equal(rules.status(find(database, number)), 'closed');
  assert.deepEqual(
    sent.map((email) => email.to),
    ['ada@example.com', 'grace@example.com'],
  );
});

test('every email ends with the address', () => {
  const number = refund(desk);
  desk.assign(number, 'Grace');
  desk.reply(number, 'It is on its way.');
  desk.close(number);
  assert.equal(sent.length, 5);
  for (const email of sent) {
    assert.match(email.body, /\n\nDeskflow Ltd, 5 Mill Road, Leeds$/);
  }
});

test('a page shows a ticket nobody has', () => {
  assert.deepEqual(screens.page(database, refund(desk)).split('\n'), [
    'Ticket 1: Refund, please',
    '  customer  Ada',
    '  team      Billing',
    '  agent     nobody yet',
    '  answer    within 4 h',
    '  status    open',
  ]);
});

test('the report counts the open tickets', () => {
  refund(desk);
  desk.close(refund(desk));
  // A vip ticket has one hour, so it is due soon from the start.
  desk.submit('ada@example.com', 'Refund, now', 'refund', 'vip');
  assert.equal(
    screens.report(database, NOW),
    'Open tickets\n  Billing: 2, late 0, soon 1',
  );
});

test('an empty desk has an empty report', () => {
  assert.equal(screens.report(database, NOW), 'Open tickets');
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
  assert.deepEqual(desk.enter(weekend), [1, 2]);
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
  assert.throws(() => desk.enter([...weekend, typo]), /bne@example\.com/);
  assert.equal(screens.report(database, NOW), 'Open tickets');
  assert.deepEqual(sent, []);
});

test('every ticket gets the time of its own call', () => {
  let time = 1_000;
  const desk = new Desk(database, send, () => time);
  const first = refund(desk);
  time = 9_000;
  const second = refund(desk);
  assert.equal(find(database, first).opened, 1_000);
  assert.equal(find(database, second).opened, 9_000);
});

test('a practice desk has its own tickets and emails', () => {
  const printed: Message[] = [];
  using memory = storage.connect();
  storage.reset(memory);
  const practice = new Desk(
    memory,
    (message) => printed.push(message),
    () => NOW,
  );
  practice.assign(refund(practice), 'Mia');
  assert.deepEqual(
    printed.map((email) => email.to),
    ['ada@example.com', 'mia@example.com'],
  );
  assert.equal(screens.report(database, NOW), 'Open tickets');
  assert.deepEqual(sent, []);
});
