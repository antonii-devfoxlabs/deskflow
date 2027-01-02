// Who is at work, and who gets the tickets that nobody has.

import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';

import { Desk } from '../src/desk.ts';
import { FakeMail, MemoryCustomers, MemoryTickets } from '../src/memory.ts';
import * as morning from '../src/morning.ts';
import { fewest, turns } from '../src/ways.ts';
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

test('the agents get the tickets in turn', () => {
  for (let i = 0; i < 4; i += 1) refund();
  desk.assign(2, 'Mia');
  assert.deepEqual(desk.distribute([], turns), [
    [1, 'Grace'],
    [3, 'Omar'],
    [4, 'Mia'],
  ]);
});

test('an agent who is away gets no new ticket', () => {
  for (let i = 0; i < 3; i += 1) refund();
  assert.deepEqual(desk.distribute(['Mia'], turns), [
    [1, 'Grace'],
    [2, 'Omar'],
    [3, 'Grace'],
  ]);
});

test('an agent who is away still gets the morning list', () => {
  desk.assign(refund(), 'Omar');
  desk.distribute(['Omar'], turns);
  mail.sent.length = 0;
  morning.remind(tickets, mail.send);
  assert.deepEqual(
    mail.sent.map((message) => message.to),
    ['omar@example.com'],
  );
});

test('if nobody is at work, the tickets wait', () => {
  refund();
  assert.deepEqual(desk.distribute(['Grace', 'Omar', 'Mia'], turns), []);
});

test('in turn means the whole list', () => {
  for (let i = 0; i < 7; i += 1) refund();
  desk.assign(1, 'Omar');
  desk.assign(2, 'Omar');
  assert.deepEqual(desk.distribute([], turns), [
    [3, 'Grace'],
    [4, 'Omar'],
    [5, 'Mia'],
    [6, 'Grace'],
    [7, 'Omar'],
  ]);
});

test('the fewest counts from the first ticket', () => {
  for (let i = 0; i < 7; i += 1) refund();
  desk.assign(1, 'Omar');
  desk.assign(2, 'Omar');
  assert.deepEqual(desk.distribute([], fewest), [
    [3, 'Grace'],
    [4, 'Mia'],
    [5, 'Grace'],
    [6, 'Mia'],
    [7, 'Grace'],
  ]);
});

test('the agent with the fewest tickets is next', () => {
  const loads = new Map([
    ['Grace', 2],
    ['Omar', 3],
    ['Mia', 1],
  ]);
  assert.equal(fewest(loads, 0), 'Mia');
});

test('if two have the fewest, the first one is next', () => {
  const loads = new Map([
    ['Grace', 2],
    ['Omar', 1],
    ['Mia', 1],
  ]);
  assert.equal(fewest(loads, 0), 'Omar');
});
