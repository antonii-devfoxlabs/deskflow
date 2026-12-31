// The edge, tested against the mail provider's stand-in.

import assert from 'node:assert/strict';
import { test } from 'node:test';

import * as delivery from '../src/delivery.js';
import { Mailer, outbox } from '../src/vendor/mailer.js';

test('every email goes to the mailer that was passed in', () => {
  outbox.length = 0;
  const send = delivery.through(new Mailer('deskflow'));
  send({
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
