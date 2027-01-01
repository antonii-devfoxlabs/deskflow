// The edge, tested against the providers' stand-ins.

import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';

import * as delivery from '../src/delivery.ts';
import { NotSent, type Send } from '../src/desk.ts';
import { FakeMail } from '../src/memory.ts';
import { Message } from '../src/messages.ts';
import { Chat, posts } from '../src/vendor/chat.ts';
import { Mailer, outbox } from '../src/vendor/mailer.ts';
import { Sms, texts } from '../src/vendor/sms.ts';

// The real send, with a stand-in for every provider.
function providers(): Send {
  return delivery.through(
    new Mailer('deskflow'),
    new Chat('deskflow'),
    new Sms('deskflow'),
  );
}

test('every email goes to the mailer', () => {
  outbox.length = 0;
  providers()(new Message('ada@example.com', 'Ticket 1', 'Hello Ada'));
  assert.deepEqual(outbox, [
    {
      from: 'desk@example.com',
      to: ['ada@example.com'],
      subject: 'Ticket 1',
      text: 'Hello Ada',
    },
  ]);
});

test('every post goes to the chat', () => {
  posts.length = 0;
  providers()(new Message('@ada', 'Ticket 1', 'Hello Ada', 'chat'));
  assert.deepEqual(posts, [{ name: '@ada', text: 'Hello Ada' }]);
});

test('every SMS goes to the phone', () => {
  texts.length = 0;
  const number = '+44 7700 900456';
  providers()(new Message(number, 'Ticket 2', 'Hello Ben', 'sms'));
  assert.deepEqual(texts, [{ number, words: 'Hello Ben' }]);
});

for (const channel of ['email', 'chat', 'sms']) {
  test(`${channel}: a refusal is heard as not sent`, () => {
    const hello = new Message('nobody', 'Ticket 1', 'Hello', channel);
    assert.throws(() => providers()(hello), NotSent);
  });
}

test('the real send and the fake refuse in the same way', () => {
  const mail = new FakeMail();
  mail.refuse('grace');
  const hello = new Message('grace', 'Ticket 1', 'Hello Grace');
  for (const send of [providers(), mail.send]) {
    assert.throws(() => send(hello), NotSent);
  }
});

test('a guarded send refuses a stopped address', () => {
  const mail = new FakeMail();
  const send = delivery.guarded(mail.send, ['omar@example.com']);
  const yours = new Message(
    'omar@example.com',
    'Ticket 2 is yours',
    'Hello Omar',
  );
  assert.throws(() => send(yours), NotSent);
  assert.deepEqual(mail.sent, []);
});

test('a guarded send hands on every other message', () => {
  const mail = new FakeMail();
  const send = delivery.guarded(mail.send, ['omar@example.com']);
  const yours = new Message(
    'grace@example.com',
    'Ticket 1 is yours',
    'Hello Grace',
  );
  send(yours);
  assert.deepEqual(mail.sent, [yours]);
});

test('a logged send sends, and writes a line', (t) => {
  const folder = mkdtempSync(join(tmpdir(), 'deskflow-'));
  t.after(() => rmSync(folder, { recursive: true }));
  const log = join(folder, 'messages.log');
  const mail = new FakeMail();
  const send = delivery.logged(mail.send, log);
  const hello = new Message('ada@example.com', 'Ticket 1', 'Hello Ada');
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
  const guarded = delivery.guarded(new FakeMail().send, ['omar@example.com']);
  const send = delivery.logged(guarded, log);
  const yours = new Message(
    'omar@example.com',
    'Ticket 2 is yours',
    'Hello Omar',
  );
  assert.throws(() => send(yours), NotSent);
  assert.equal(
    readFileSync(log, 'utf8'),
    'omar@example.com: Ticket 2 is yours (not sent)\n',
  );
});
