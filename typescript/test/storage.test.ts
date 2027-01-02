// What only the SQLite storage can show.

import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, beforeEach, test, type TestContext } from 'node:test';

import { Checklist } from '../src/checklist.ts';
import { NotAllowed, NotLoaded } from '../src/customer.ts';
import * as desk from '../src/desk.ts';
import { FakeMail } from '../src/memory.ts';
import * as screens from '../src/screens.ts';
import * as storage from '../src/storage.ts';
import { FakeClock } from './fakes.ts';
import type { NewTicket } from '../src/ticket.ts';

const database = storage.connect(':memory:');
const tickets = new storage.SqliteTickets(database);
const customers = new storage.SqliteCustomers(database);

beforeEach(() => storage.reset(database));

after(() => database.close());

function draft(): NewTicket {
  const call = {
    email: 'ada@example.com',
    subject: 'Refund, please',
    category: 'refund',
    priority: 'high',
    steps: new Checklist([]),
  };
  return desk.draft(customers, call, 1_000);
}

// The name of a file in a folder that is gone after the test.
function newFile(t: TestContext): string {
  const folder = mkdtempSync(join(tmpdir(), 'deskflow-'));
  t.after(() => rmSync(folder, { recursive: true }));
  return join(folder, 'deskflow.db');
}

// Node.js refuses to delete a customer who still has a ticket. Another
// program may allow it, so this check is off until the test is over.
function removeCustomers(t: TestContext): void {
  database.exec('PRAGMA foreign_keys = OFF; DELETE FROM customers');
  t.after(() => database.exec('PRAGMA foreign_keys = ON'));
}

test('one broken draft, and no ticket is added', () => {
  const broken = { ...draft(), subject: null as unknown as string };
  assert.throws(() => tickets.add([draft(), broken]), /NOT NULL/);
  assert.deepEqual(tickets.active(), []);
});

test('the database keeps a removed ticket', () => {
  const [number] = tickets.add([draft()]);
  tickets.remove(number!);
  assert.equal(tickets.get(number!), undefined);
  assert.deepEqual(tickets.active(), []);
  assert.equal(database.prepare('SELECT id FROM tickets').all().length, 1);
});

test('a page asks no question about the customer', (t) => {
  const [number] = tickets.add([draft()]);
  const { mock } = t.mock.method(database, 'prepare');
  screens.page(desk.find(tickets, number!));
  const questions = mock.calls.map((call) => call.arguments[0]);
  assert.equal(questions.length, 1);
  assert.match(questions[0]!, /FROM tickets/);
});

for (const [priority, expected] of [
  ['high', 0],
  ['urgent', 1],
] as const) {
  test(`${priority}: asks for the customer ${expected} times`, (t) => {
    const [number] = tickets.add([{ ...draft(), priority }]);
    const send = new FakeMail().send;
    const team = new desk.Desk(
      tickets,
      customers,
      send,
      new FakeClock().read,
    );
    const { mock } = t.mock.method(database, 'prepare');
    team.assign(number!, 'Grace');
    const questions = mock.calls.map((call) => call.arguments[0]);
    const about = questions.filter((text) => text.includes('FROM customers'));
    assert.equal(about.length, expected);
  });
}

test('a refused look asks no question about the customer', (t) => {
  const [number] = tickets.add([{ ...draft(), assignee: 'Omar' }]);
  const { mock } = t.mock.method(database, 'prepare');
  const ticket = desk.findFor(tickets, number!, 'Mia');
  assert.throws(() => screens.contact(ticket), NotAllowed);
  const questions = mock.calls.map((call) => call.arguments[0]);
  assert.equal(questions.length, 1);
  assert.match(questions[0]!, /FROM tickets/);
});

test('a page is still there when its customer is gone', (t) => {
  const [number] = tickets.add([draft()]);
  removeCustomers(t);
  const ticket = desk.find(tickets, number!);
  assert.match(screens.page(ticket), /^Ticket 1: Refund, please\n/);
  assert.throws(() => screens.contact(ticket), NotLoaded);
});

const steps: Record<string, (team: desk.Desk, number: number) => void> = {
  assign: (team, number) => team.assign(number, 'Omar'),
  reply: (team, number) => team.reply(number, 'Try it again.'),
  close: (team, number) => team.close(number),
};

for (const [name, step] of Object.entries(steps)) {
  test(`${name}: nothing is saved without its message`, (t) => {
    const urgent = { ...draft(), priority: 'urgent', assignee: 'Grace' };
    const [number] = tickets.add([urgent]);
    const send = new FakeMail().send;
    const team = new desk.Desk(
      tickets,
      customers,
      send,
      new FakeClock().read,
    );
    removeCustomers(t);
    const before = tickets.active();
    assert.throws(() => step(team, number!), NotLoaded);
    assert.deepEqual(tickets.active(), before);
  });
}

test('a ticket is still there when the file is opened again', (t) => {
  const path = newFile(t);
  const today = storage.connect(path);
  storage.reset(today);
  const [number] = new storage.SqliteTickets(today).add([draft()]);
  today.close();
  const tomorrow = storage.connect(path);
  const ticket = desk.find(new storage.SqliteTickets(tomorrow), number!);
  tomorrow.close();
  assert.equal(ticket.subject, 'Refund, please');
});

test('an older file gets the new name, and keeps its ticket', (t) => {
  const path = newFile(t);
  const older = storage.connect(path);
  storage.reset(older);
  const taken = { ...draft(), assignee: 'Grace' };
  const [number] = new storage.SqliteTickets(older).add([taken]);
  // Back to the name that the column had before.
  older.exec('ALTER TABLE tickets RENAME COLUMN agent_name TO assignee');
  older.close();
  const database = storage.connect(path);
  const ticket = desk.find(new storage.SqliteTickets(database), number!);
  database.close();
  assert.equal(ticket.assignee, 'Grace');
});

test('an older file gets the new flag, and keeps its ticket', (t) => {
  const path = newFile(t);
  const older = storage.connect(path);
  storage.reset(older);
  const [number] = new storage.SqliteTickets(older).add([draft()]);
  // Back to the columns that the table had before.
  older.exec('ALTER TABLE tickets DROP COLUMN reopened');
  older.close();
  const database = storage.connect(path);
  const ticket = desk.find(new storage.SqliteTickets(database), number!);
  database.close();
  assert.equal(ticket.reopened, 0);
});

test('a wrong deadline in the file never becomes a ticket', () => {
  const [number] = tickets.add([draft()]);
  database.exec('UPDATE tickets SET due = opened - 3600');
  assert.throws(() => tickets.get(number!), /is not after 1000/);
  assert.throws(() => tickets.active(), /is not after 1000/);
});
