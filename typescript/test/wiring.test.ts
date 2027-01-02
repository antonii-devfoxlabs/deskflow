// The wiring: one factory brings every part that touches the world.

import assert from 'node:assert/strict';
import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { type TestContext, test } from 'node:test';

import { Email } from '../src/address.ts';
import { Checklist } from '../src/checklist.ts';
import * as delivery from '../src/delivery.ts';
import { draft, find, NotSent } from '../src/desk.ts';
import { NotOpen } from '../src/guard.ts';
import { MemoryFactory } from '../src/memory.ts';
import * as messages from '../src/messages.ts';
import * as morning from '../src/morning.ts';
import { posts } from '../src/vendor/chat.ts';
import { outbox } from '../src/vendor/mailer.ts';
import { alerts } from '../src/vendor/push.ts';
import { texts } from '../src/vendor/sms.ts';
import * as wiring from '../src/wiring.ts';

test('the desk and the morning use the same parts', () => {
  const factory = new MemoryFactory();
  const app = wiring.build(factory);
  const number = app.desk.submit(
    'ada@example.com',
    'Refund, please',
    'refund',
    'high',
  );
  app.desk.assign(number, 'Grace');
  morning.remind(app.tickets, app.send);
  assert.deepEqual(
    factory.mail.sent.map((each) => [each.to, each.subject]),
    [
      ['ada@example.com', 'Ticket 1: Refund, please'],
      ['grace@example.com', 'Ticket 1 is yours'],
      ['grace@example.com', 'Your open tickets'],
    ],
  );
});

test('a closed ticket is in no morning message', () => {
  const factory = new MemoryFactory();
  const app = wiring.build(factory);
  const number = app.desk.submit(
    'ada@example.com',
    'Refund, please',
    'refund',
    'high',
  );
  app.desk.assign(number, 'Grace');
  app.desk.close(number);
  factory.mail.sent.length = 0;
  morning.remind(app.tickets, app.send);
  assert.deepEqual(factory.mail.sent, []);
});

// The test runs in an empty folder until its end.
function enterEmptyFolder(t: TestContext): string {
  const folder = mkdtempSync(join(tmpdir(), 'deskflow-'));
  const before = process.cwd();
  process.chdir(folder);
  t.after(() => {
    process.chdir(before);
    rmSync(folder, { recursive: true });
  });
  return folder;
}

test('a practice touches nothing of the real desk', (t) => {
  const folder = enterEmptyFolder(t);
  outbox.length = 0;
  using factory = wiring.choose({ DESKFLOW_MODE: 'practice' });
  factory.reset();
  const app = wiring.build(factory);
  app.desk.submit('ada@example.com', 'Refund, please', 'refund', 'high');
  assert.deepEqual(outbox, []);
  const files = readdirSync(folder).sort();
  assert.deepEqual(files, ['practice.db', 'practice.log']);
  const log = readFileSync('practice.log', 'utf8');
  assert.equal(log, 'ada@example.com: Ticket 1: Refund, please\n');
});

for (const mode of ['real', 'practice']) {
  test(`a stopped address is refused in the mode ${mode}`, (t) => {
    enterEmptyFolder(t);
    using factory = wiring.choose({
      DESKFLOW_MODE: mode,
      DESKFLOW_STOPPED: 'omar@example.com mia@example.com',
    });
    const send = factory.send();
    for (const name of ['omar', 'mia']) {
      const to = `${name}@example.com`;
      assert.throws(
        () => send({ to, subject: 'Hello', body: 'Hello' }),
        NotSent,
      );
    }
    send({ to: 'grace@example.com', subject: 'Hello', body: 'Hello' });
  });
}

test('a wrong word in the setting stops the program', () => {
  const settings = { DESKFLOW_STOPPED: 'ben@example.com,mia@example.com' };
  assert.throws(() => wiring.choose(settings), /is not an email address/);
});

test('a stopped person is reached on no channel', (t) => {
  enterEmptyFolder(t);
  texts.length = 0;
  using factory = wiring.choose({ DESKFLOW_STOPPED: 'ben@example.com' });
  const hello = { to: 'ben@example.com', subject: 'Hello', body: 'Hello' };
  assert.throws(() => factory.send()(hello), NotSent);
  assert.deepEqual(texts, []);
});

test('every kind of message goes out on every channel', (t) => {
  enterEmptyFolder(t);
  for (const provided of [outbox, posts, texts, alerts]) {
    provided.length = 0;
  }
  using factory = wiring.choose({});
  factory.reset();
  const app = wiring.build(factory);
  const call = {
    email: 'ben@example.com',
    subject: 'The app is slow',
    category: 'slow',
    priority: 'normal',
    steps: new Checklist([]),
  };
  const ticket = {
    ...draft(factory.customers(), call, 0, []),
    id: 1,
    state: 'in progress' as const,
    assignee: 'Omar',
  };
  for (const name of ['omar', 'ada', 'ben', 'grace']) {
    const to = `${name}@example.com`;
    const customer = { ...ticket.customer, email: new Email(to) };
    const sentTo = { ...ticket, customer };
    app.send(messages.opened(sentTo));
    app.send(messages.assigned(sentTo, to));
    app.send(messages.answered(sentTo, 'Try it again now.'));
    app.send(messages.closed(sentTo, to));
    app.send(messages.reminded([[{ ...ticket, customer: 2 }, 'open']], to));
  }
  const counts = [outbox, posts, texts, alerts].map((sent) => sent.length);
  assert.deepEqual(counts, [5, 5, 5, 5]);
});

test('an urgent ticket says so in an email', (t) => {
  enterEmptyFolder(t);
  using factory = wiring.choose({});
  factory.reset();
  const { desk } = wiring.build(factory);
  const number = desk.submit(
    'ada@example.com',
    'It is down',
    'crash',
    'urgent',
  );
  desk.assign(number, 'Omar');
  assert.equal(outbox.at(-1)?.subject, 'URGENT: Ticket 1 is yours');
});

test('an old setting moves no file', (t) => {
  const folder = enterEmptyFolder(t);
  using factory = wiring.choose({ DESKFLOW_DB: 'practice.db' });
  factory.reset();
  const app = wiring.build(factory);
  app.desk.submit('ada@example.com', 'Refund, please', 'refund', 'high');
  const files = readdirSync(folder).sort();
  assert.deepEqual(files, ['deskflow.db', 'messages.log']);
});

test('reset empties a desk that is already built', () => {
  const factories: wiring.ProgramFactory[] = [
    new MemoryFactory(),
    new wiring.SqliteFactory(':memory:', delivery.pretend),
  ];
  for (const each of factories) {
    using factory = each;
    factory.reset();
    const app = wiring.build(factory);
    const number = app.desk.submit(
      'ada@example.com',
      'Refund, please',
      'refund',
      'high',
    );
    factory.reset();
    assert.equal(app.tickets.get(number), undefined);
  }
});

test('a reader shows a ticket and saves none', () => {
  const factory = new MemoryFactory();
  const app = wiring.build(factory);
  const number = app.desk.submit(
    'ada@example.com',
    'Refund, please',
    'refund',
    'high',
  );
  const tickets = wiring.reader(factory);
  const ticket = find(tickets, number);
  assert.equal(ticket.subject, 'Refund, please');
  assert.throws(
    () => tickets.save({ ...ticket, subject: 'Refund' }),
    new NotOpen('save is not open here'),
  );
});

test('a mode that nobody knows is refused', () => {
  assert.throws(
    () => wiring.choose({ DESKFLOW_MODE: 'practise' }),
    /not practise/,
  );
});
