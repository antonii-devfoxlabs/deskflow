// The tickets in SQLite: what the collection promises.

import assert from 'node:assert/strict';
import { after, beforeEach, test } from 'node:test';

import * as desk from '../src/desk.ts';
import * as storage from '../src/storage.ts';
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
  };
  return desk.draft(customers, call, 1_000);
}

test('a saved ticket comes back as it was', () => {
  const [id] = tickets.add([draft()]);
  const changed = {
    ...draft(),
    id: id!,
    subject: 'Refund for order 1042',
    assignee: 'Grace',
    started: 1,
    due: 2_000,
  };
  tickets.save(changed);
  assert.deepEqual(tickets.get(changed.id), changed);
});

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
