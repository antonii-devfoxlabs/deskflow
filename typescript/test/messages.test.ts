// Every person reads the desk's messages on their own channel.

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { MemoryCustomers } from '../src/memory.ts';
import * as messages from '../src/messages.ts';
import type { Ticket } from '../src/ticket.ts';

function ticket(email: string): Ticket {
  return {
    id: 1,
    customer: new MemoryCustomers().get(email)!,
    subject: 'The app is slow',
    category: 'slow',
    priority: 'normal',
    team: 'Technical',
    assignee: 'Omar',
    started: 1,
    waiting: 0,
    closed: 0,
    opened: 0,
    due: 0,
  };
}

test('Ada reads the answer in the chat', () => {
  const message = messages.answered(ticket('ada@example.com'), 'Try it now.');
  assert.equal(message.channel, 'chat');
  assert.equal(
    message.body,
    '*Ticket 1: The app is slow*\nTry it now.\n\nOmar',
  );
});

test('Ben reads the answer on his phone', () => {
  const message = messages.answered(ticket('ben@example.com'), 'Try it now.');
  assert.equal(message.channel, 'sms');
  assert.equal(
    message.body,
    'Ticket 1: The app is slow. Try it now.\n\nOmar',
  );
});

test('an agent reads an email', () => {
  const message = messages.closed(
    ticket('ben@example.com'),
    'omar@example.com',
  );
  assert.equal(message.channel, 'email');
  assert.equal(
    message.body,
    'The app is slow\n\nDeskflow Ltd, 5 Mill Road, Leeds',
  );
});

test('a long subject still fits into one SMS', () => {
  const long = { ...ticket('ben@example.com'), subject: 'slow '.repeat(40) };
  assert.equal(messages.opened(long).body.length, 160);
});
