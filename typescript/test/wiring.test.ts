// The wiring: one factory brings every part that touches the world.

import assert from 'node:assert/strict';
import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { type TestContext, test } from 'node:test';

import * as delivery from '../src/delivery.ts';
import { find, NotSent } from '../src/desk.ts';
import { NotOpen } from '../src/guard.ts';
import { MemoryFactory } from '../src/memory.ts';
import { Message } from '../src/messages.ts';
import * as morning from '../src/morning.ts';
import { outbox } from '../src/vendor/mailer.ts';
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
      ['@ada', 'Ticket 1: Refund, please'],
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
  assert.equal(log, '@ada: Ticket 1: Refund, please\n');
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
      const hello = new Message(to, 'Hello', 'Hello');
      assert.throws(() => send(hello), NotSent);
    }
    send(new Message('grace@example.com', 'Hello', 'Hello'));
  });
}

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
    () => tickets.save({ ...ticket, started: 1 }),
    new NotOpen('save is not open here'),
  );
});

test('a mode that nobody knows is refused', () => {
  assert.throws(
    () => wiring.choose({ DESKFLOW_MODE: 'practise' }),
    /not practise/,
  );
});
