// The morning message, tested without a database.

import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';

import { AGENTS, Desk } from '../src/desk.ts';
import { FakeMail, MemoryCustomers, MemoryTickets } from '../src/memory.ts';
import * as morning from '../src/morning.ts';
import { FakeClock } from './fakes.ts';

let tickets: MemoryTickets;
let mail: FakeMail;
let desk: Desk;

beforeEach(() => {
  tickets = new MemoryTickets();
  mail = new FakeMail();
  desk = new Desk(
    tickets,
    new MemoryCustomers(),
    mail.send,
    new FakeClock().read,
  );
});

function refund(): number {
  return desk.submit('ada@example.com', 'Refund, please', 'refund', 'high');
}

test('an agent gets a list of their open tickets', () => {
  const [first, second] = [refund(), refund()];
  desk.assign(first, 'Grace');
  desk.assign(second, 'Grace');
  desk.reply(second, 'It is on its way.');
  mail.sent.length = 0;
  morning.remind(tickets, mail.send);
  assert.equal(mail.sent.length, 1);
  const { to, subject, body } = mail.sent[0]!;
  assert.deepEqual([to, subject], ['grace@example.com', 'Your open tickets']);
  assert.equal(
    body,
    'Ticket 1: Refund, please, in progress\n' +
      'Ticket 2: Refund, please, waiting for the customer\n\n' +
      'Deskflow Ltd, 5 Mill Road, Leeds',
  );
});

test('an agent without open tickets gets no list', () => {
  const number = refund();
  desk.assign(number, 'Grace');
  desk.close(number);
  mail.sent.length = 0;
  morning.remind(tickets, mail.send);
  assert.deepEqual(mail.sent, []);
});

test('every agent of the desk gets a list', () => {
  for (const agent of AGENTS.keys()) {
    desk.assign(refund(), agent);
  }
  mail.sent.length = 0;
  morning.remind(tickets, mail.send);
  assert.deepEqual(
    mail.sent.map((message) => message.to),
    [...AGENTS.values()],
  );
});

test('one refused message does not stop the others', () => {
  for (const agent of AGENTS.keys()) {
    desk.assign(refund(), agent);
  }
  mail.sent.length = 0;
  mail.refuse('grace@example.com');
  assert.deepEqual(morning.remind(tickets, mail.send), ['grace@example.com']);
  assert.deepEqual(
    mail.sent.map((message) => message.to),
    ['omar@example.com', 'mia@example.com'],
  );
});

test('a list starts with the most urgent ticket', () => {
  const slow = desk.submit('ada@example.com', 'It is slow', 'slow', 'normal');
  desk.assign(slow, 'Grace');
  desk.assign(refund(), 'Grace');
  morning.remind(tickets, mail.send);
  assert.deepEqual(mail.sent.at(-1)!.body.split('\n').slice(0, 2), [
    'Ticket 2: Refund, please, in progress',
    'Ticket 1: It is slow, in progress',
  ]);
});

test('a removed ticket is in no list', () => {
  const [first, duplicate] = [refund(), refund()];
  desk.assign(first, 'Grace');
  desk.assign(duplicate, 'Grace');
  desk.remove(duplicate);
  mail.sent.length = 0;
  morning.remind(tickets, mail.send);
  const lists = mail.sent.map((message) => message.body).join('\n');
  assert.match(lists, /Ticket 1/);
  assert.doesNotMatch(lists, /Ticket 2/);
});
