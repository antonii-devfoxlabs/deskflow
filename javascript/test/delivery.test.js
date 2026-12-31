// The edge, tested against the mail provider's stand-in.

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { deliver } from '../src/delivery.js';
import { outbox } from '../src/vendor/mailer.js';

test('deliver hands the email to the provider', () => {
  outbox.length = 0;
  deliver({
    to: 'ada@example.com',
    subject: 'Ticket 1',
    body: 'Hello Ada',
  });
  assert.deepEqual(outbox, [
    {
      from: 'desk@example.com',
      to: ['ada@example.com'],
      subject: 'Ticket 1',
      text: 'Hello Ada',
    },
  ]);
});
