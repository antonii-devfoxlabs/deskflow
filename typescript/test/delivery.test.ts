// The edge, tested against the mail provider's stand-in.

import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';

import * as delivery from '../src/delivery.ts';
import { NotSent } from '../src/desk.ts';
import type { Message } from '../src/emails.ts';
import { Mailer, outbox } from '../src/vendor/mailer.ts';
import { FakeMail } from './fakes.ts';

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

test('the real send and the fake refuse in the same way', () => {
  const mail = new FakeMail();
  mail.refuse('grace');
  const hello = { to: 'grace', subject: 'Ticket 1', body: 'Hello Grace' };
  for (const send of [delivery.through(new Mailer('deskflow')), mail.send]) {
    assert.throws(() => send(hello), NotSent);
  }
});

test('a logged send sends, and writes a line', (t) => {
  const folder = mkdtempSync(join(tmpdir(), 'deskflow-'));
  t.after(() => rmSync(folder, { recursive: true }));
  const log = join(folder, 'emails.log');
  const sent: Message[] = [];
  const send = delivery.logged((message) => sent.push(message), log);
  const hello = {
    to: 'ada@example.com',
    subject: 'Ticket 1',
    body: 'Hello Ada',
  };
  send(hello);
  send(hello);
  assert.deepEqual(sent, [hello, hello]);
  assert.equal(
    readFileSync(log, 'utf8'),
    'ada@example.com: Ticket 1\nada@example.com: Ticket 1\n',
  );
});
