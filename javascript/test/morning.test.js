// The morning email, tested through a real database.

import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, beforeEach, test } from 'node:test';

import * as desk from '../src/desk.js';
import * as morning from '../src/morning.js';
import * as storage from '../src/storage.js';

// Every email the desk sends in a test, oldest first.
const sent = [];
const send = (message) => sent.push(message);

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

function refund() {
  return desk.submit(
    'ada@example.com',
    'Refund, please',
    'refund',
    'high',
    send,
  );
}

test('an agent gets a list of their open tickets', () => {
  const [first, second] = [refund(), refund()];
  desk.assign(first, 'Grace', send);
  desk.assign(second, 'Grace', send);
  desk.reply(second, 'It is on its way.', send);
  sent.length = 0;
  morning.remind(database, send);
  assert.deepEqual(sent, [
    {
      to: 'grace@example.com',
      subject: 'Your open tickets',
      body: [
        'Ticket 1: Refund, please, in progress',
        'Ticket 2: Refund, please, waiting for the customer',
        '',
        'Deskflow Ltd, 5 Mill Road, Leeds',
      ].join('\n'),
    },
  ]);
});

test('an agent without open tickets gets no list', () => {
  const number = refund();
  desk.assign(number, 'Grace', send);
  desk.close(number, send);
  sent.length = 0;
  morning.remind(database, send);
  assert.deepEqual(sent, []);
});

test('every agent of the desk gets a list', () => {
  for (const agent of desk.AGENTS.keys()) {
    desk.assign(refund(), agent, send);
  }
  sent.length = 0;
  morning.remind(database, send);
  assert.deepEqual(
    sent.map((email) => email.to),
    [...desk.AGENTS.values()],
  );
});
