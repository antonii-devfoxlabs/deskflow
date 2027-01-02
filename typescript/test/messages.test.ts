// The words of a message, tested without a desk.

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { Checklist } from '../src/checklist.ts';
import * as desk from '../src/desk.ts';
import { MemoryCustomers } from '../src/memory.ts';
import * as messages from '../src/messages.ts';

test('the customer reads who works on an urgent ticket', () => {
  const call = {
    email: 'ada@example.com',
    subject: 'It is down',
    category: 'crash',
    priority: 'urgent',
    steps: new Checklist([]),
  };
  const ticket = { ...desk.draft(new MemoryCustomers(), call, 0, []), id: 1 };
  assert.deepEqual(messages.taken(ticket, 'Grace'), {
    to: 'ada@example.com',
    subject: 'Ticket 1: It is down',
    body: 'Hello Ada, Grace works on it now.',
  });
});
