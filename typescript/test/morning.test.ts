// The morning email, tested through a real database, kept in memory.

import assert from 'node:assert/strict';
import { after, beforeEach, test } from 'node:test';

import { AGENTS, Desk } from '../src/desk.ts';
import type { Message } from '../src/emails.ts';
import * as morning from '../src/morning.ts';
import * as storage from '../src/storage.ts';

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

function refund(): number {
  return desk.submit('ada@example.com', 'Refund, please', 'refund', 'high');
}

test('an agent gets a list of their open tickets', () => {
  const [first, second] = [refund(), refund()];
  desk.assign(first, 'Grace');
  desk.assign(second, 'Grace');
  desk.reply(second, 'It is on its way.');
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
  desk.assign(number, 'Grace');
  desk.close(number);
  sent.length = 0;
  morning.remind(database, send);
  assert.deepEqual(sent, []);
});

test('every agent of the desk gets a list', () => {
  for (const agent of AGENTS.keys()) {
    desk.assign(refund(), agent);
  }
  sent.length = 0;
  morning.remind(database, send);
  assert.deepEqual(
    sent.map((email) => email.to),
    [...AGENTS.values()],
  );
});
