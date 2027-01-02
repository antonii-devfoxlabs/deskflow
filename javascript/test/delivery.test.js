// The way of a message, from the desk to its channel.

import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';

import { Email } from '../src/address.js';
import * as channels from '../src/channels.js';
import * as delivery from '../src/delivery.js';
import { NotSent } from '../src/desk.js';
import { FakeMail } from '../src/memory.js';
import { Mailer } from '../src/vendor/mailer.js';

test('every person is reached on their own channel', () => {
  const email = new FakeMail();
  const chat = new FakeMail();
  const sms = new FakeMail();
  const push = new FakeMail();
  const send = delivery.reach({
    email: email.send,
    chat: chat.send,
    sms: sms.send,
    push: push.send,
  });
  const hello = { subject: 'Ticket 1', body: 'Hello' };
  for (const person of ['ada', 'ben', 'grace', 'omar']) {
    send({ to: `${person}@example.com`, ...hello });
  }
  assert.deepEqual(chat.sent, [{ to: '@ada', ...hello }]);
  assert.deepEqual(sms.sent, [{ to: '+44 7700 900456', ...hello }]);
  assert.deepEqual(push.sent, [{ to: 'phone-17', ...hello }]);
  assert.deepEqual(email.sent, [{ to: 'omar@example.com', ...hello }]);
});

test('the real send and the fake refuse in the same way', () => {
  const mail = new FakeMail();
  mail.refuse('grace');
  const hello = { to: 'grace', subject: 'Ticket 1', body: 'Hello Grace' };
  for (const send of [channels.email(new Mailer('deskflow')), mail.send]) {
    assert.throws(() => send(hello), NotSent);
  }
});

test('a guarded send refuses a stopped address', () => {
  const mail = new FakeMail();
  const send = delivery.guarded(mail.send, [new Email('omar@example.com')]);
  const yours = {
    to: 'omar@example.com',
    subject: 'Ticket 2 is yours',
    body: 'Hello Omar',
  };
  assert.throws(() => send(yours), NotSent);
  assert.deepEqual(mail.sent, []);
});

test('a guarded send hands on every other message', () => {
  const mail = new FakeMail();
  const send = delivery.guarded(mail.send, [new Email('omar@example.com')]);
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
  const log = join(folder, 'messages.log');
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

test('a logged send shows a refused message, and hands on the no', (t) => {
  const folder = mkdtempSync(join(tmpdir(), 'deskflow-'));
  t.after(() => rmSync(folder, { recursive: true }));
  const log = join(folder, 'messages.log');
  const guarded = delivery.guarded(new FakeMail().send, [
    new Email('omar@example.com'),
  ]);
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
