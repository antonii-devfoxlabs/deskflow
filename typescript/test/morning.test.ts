// The morning email, tested through a real database, kept in memory.

import assert from 'node:assert/strict';
import { after, beforeEach, test } from 'node:test';

import { AGENTS, Desk } from '../src/desk.ts';
import * as morning from '../src/morning.ts';
import * as storage from '../src/storage.ts';
import { FakeMail } from './fakes.ts';

// The time at the desk in every test, in seconds since 1970.
const NOW = 1_800_000_000;

const database = storage.connect(':memory:');
let mail: FakeMail;
let desk: Desk;

beforeEach(() => {
  storage.reset(database);
  mail = new FakeMail();
  desk = new Desk(database, mail.send, () => NOW);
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
  mail.sent.length = 0;
  morning.remind(database, mail.send);
  assert.deepEqual(mail.sent, [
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
  mail.sent.length = 0;
  morning.remind(database, mail.send);
  assert.deepEqual(mail.sent, []);
});

test('every agent of the desk gets a list', () => {
  for (const agent of AGENTS.keys()) {
    desk.assign(refund(), agent);
  }
  mail.sent.length = 0;
  morning.remind(database, mail.send);
  assert.deepEqual(
    mail.sent.map((email) => email.to),
    [...AGENTS.values()],
  );
});

test('one refused email does not stop the others', () => {
  for (const agent of AGENTS.keys()) {
    desk.assign(refund(), agent);
  }
  mail.sent.length = 0;
  mail.refuse('grace@example.com');
  assert.deepEqual(morning.remind(database, mail.send), [
    'grace@example.com',
  ]);
  assert.deepEqual(
    mail.sent.map((email) => email.to),
    ['omar@example.com', 'mia@example.com'],
  );
});
