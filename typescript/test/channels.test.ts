// The channels, tested against the providers' stand-ins.

import assert from 'node:assert/strict';
import { test } from 'node:test';

import * as channels from '../src/channels.ts';
import { NotSent } from '../src/desk.ts';
import { Chat, posts } from '../src/vendor/chat.ts';
import { Mailer, outbox } from '../src/vendor/mailer.ts';
import { alerts, Push } from '../src/vendor/push.ts';
import { Sms, texts } from '../src/vendor/sms.ts';

const BEN = '+44 7700 900456';

// A message as the desk makes it, for any channel.
function message(to: string, subject: string, body: string) {
  return { to, subject, body };
}

test('an email has a subject, and ends with the address', () => {
  outbox.length = 0;
  const send = channels.email(new Mailer('deskflow'));
  send(message('ada@example.com', 'Ticket 1', 'Hello Ada'));
  assert.deepEqual(outbox, [
    {
      from: 'desk@example.com',
      to: ['ada@example.com'],
      subject: 'Ticket 1',
      text: 'Hello Ada\n\nDeskflow Ltd, 5 Mill Road, Leeds',
    },
  ]);
});

test('an email says urgent in its subject', () => {
  outbox.length = 0;
  const send = channels.email(new Mailer('deskflow'));
  const hello = message('omar@example.com', 'Ticket 1', 'Hello');
  send({ ...hello, urgent: true });
  assert.equal(outbox.at(-1)?.subject, 'URGENT: Ticket 1');
});

test('a post starts with the subject in bold', () => {
  posts.length = 0;
  const send = channels.chat(new Chat('deskflow'));
  send(message('@ada', 'Ticket 1', 'Hello Ada'));
  assert.deepEqual(posts, [{ name: '@ada', text: '*Ticket 1*\nHello Ada' }]);
});

test('an SMS starts with our name', () => {
  texts.length = 0;
  const send = channels.sms(new Sms('deskflow'));
  send(message(BEN, 'Ticket 2', 'Hello Ben'));
  assert.deepEqual(texts, [
    { number: BEN, words: 'Deskflow: Ticket 2. Hello Ben' },
  ]);
});

test('a long text goes out in parts, and no word is lost', () => {
  texts.length = 0;
  const words = Array.from({ length: 60 }, (_, number) => `word${number}`);
  const body = words.join(' ');
  channels.sms(new Sms('deskflow'))(message(BEN, 'Ticket 2', body));
  const parts = texts.map((text) => text.words);
  assert.equal(parts.length, 3);
  assert.equal(parts.join(' '), `Deskflow: Ticket 2. ${body}`);
});

test('a link stays whole in a long text', () => {
  texts.length = 0;
  const link = 'https://help.example.com/empty-the-cache-on-your-phone';
  const body = `${'word '.repeat(20)}${link}`;
  channels.sms(new Sms('deskflow'))(message(BEN, 'Ticket 2', body));
  assert.equal(texts.at(-1)?.words, link);
});

test('spaces at the end make no empty SMS', () => {
  texts.length = 0;
  const body = 'x'.repeat(140) + ' '.repeat(40);
  channels.sms(new Sms('deskflow'))(message(BEN, 'Ticket 2', body));
  assert.equal(texts.length, 1);
});

test('a very long word is cut too', () => {
  texts.length = 0;
  const body = 'x'.repeat(400);
  channels.sms(new Sms('deskflow'))(message(BEN, 'Ticket 2', body));
  const words = texts.map((text) => text.words).join('');
  assert.equal(words.replaceAll(/[^x]/g, '').length, 400);
});

test('an urgent alert has the loud sound', () => {
  alerts.length = 0;
  const send = channels.push(new Push('deskflow'));
  send({ ...message('phone-17', 'Ticket 1', 'Hello'), urgent: true });
  assert.deepEqual(alerts, [
    {
      device: 'phone-17',
      title: 'Ticket 1',
      text: 'Hello',
      sound: 'critical',
    },
  ]);
});

test('any other alert has no sound', () => {
  alerts.length = 0;
  const send = channels.push(new Push('deskflow'));
  send(message('phone-17', 'Ticket 1', 'Hello'));
  assert.equal(alerts.at(-1)?.sound, 'none');
});

test('a refusal is heard as not sent on every channel', () => {
  for (const send of [
    channels.email(new Mailer('deskflow')),
    channels.chat(new Chat('deskflow')),
    channels.sms(new Sms('deskflow')),
    channels.push(new Push('deskflow')),
  ]) {
    assert.throws(
      () => send(message('nobody', 'Ticket 1', 'Hello')),
      NotSent,
    );
  }
});
