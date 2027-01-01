// The edge, tested against the mail provider's stand-in.

import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';

import * as delivery from '../src/delivery.ts';
import { NotSent } from '../src/desk.ts';
import { FakeMail } from '../src/memory.ts';
import { Mailer, outbox } from '../src/vendor/mailer.ts';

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

test('a guarded send refuses a stopped address', () => {
  const mail = new FakeMail();
  const send = delivery.guarded(mail.send, ['omar@example.com']);
  const yours = {
    to: 'omar@example.com',
    subject: 'Ticket 2 is yours',
    body: 'Hello Omar',
  };
  assert.throws(() => send(yours), NotSent);
  assert.deepEqual(mail.sent, []);
});

test('a guarded send hands on every other email', () => {
  const mail = new FakeMail();
  const send = delivery.guarded(mail.send, ['omar@example.com']);
  const yours = {
    to: 'grace@example.com',
    subject: 'Ticket 1 is yours',
    body: 'Hello Grace',
  };
  send(yours);
  assert.deepEqual(mail.sent, [yours]);
});

test('a logged send sends, and writes a line', (t) => {
  const folder = mkdtempSync(join(tmpdir(), 'deskflow-'));
  t.after(() => rmSync(folder, { recursive: true }));
  const log = join(folder, 'emails.log');
  const mail = new FakeMail();
  const send = delivery.logged(mail.send, log);
  const hello = {
    to: 'ada@example.com',
    subject: 'Ticket 1',
    body: 'Hello Ada',
  };
  send(hello);
  send(hello);
  assert.deepEqual(mail.sent, [hello, hello]);
  assert.equal(
    readFileSync(log, 'utf8'),
    'ada@example.com: Ticket 1\nada@example.com: Ticket 1\n',
  );
});

test('a logged send shows a refused email, and hands on the no', (t) => {
  const folder = mkdtempSync(join(tmpdir(), 'deskflow-'));
  t.after(() => rmSync(folder, { recursive: true }));
  const log = join(folder, 'emails.log');
  const guarded = delivery.guarded(new FakeMail().send, ['omar@example.com']);
  const send = delivery.logged(guarded, log);
  const yours = {
    to: 'omar@example.com',
    subject: 'Ticket 2 is yours',
    body: 'Hello Omar',
  };
  assert.throws(() => send(yours), NotSent);
  assert.equal(
    readFileSync(log, 'utf8'),
    'omar@example.com: Ticket 2 is yours (not sent)\n',
  );
});
