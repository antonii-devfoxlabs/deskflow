// The wiring: one factory brings every part that touches the world.

import assert from 'node:assert/strict';
import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';

import { MemoryFactory } from '../src/memory.ts';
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
    factory.mail.sent.map((email) => [email.to, email.subject]),
    [
      ['ada@example.com', 'Ticket 1: Refund, please'],
      ['grace@example.com', 'Ticket 1 is yours'],
      ['grace@example.com', 'Your open tickets'],
    ],
  );
});

test('a closed ticket is in no morning email', () => {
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

test('a practice touches nothing of the real desk', (t) => {
  const folder = mkdtempSync(join(tmpdir(), 'deskflow-'));
  const before = process.cwd();
  process.chdir(folder);
  t.after(() => {
    process.chdir(before);
    rmSync(folder, { recursive: true });
  });
  outbox.length = 0;
  using factory = wiring.choose({
    DESKFLOW_MODE: 'practice',
    DESKFLOW_DB: 'deskflow.db',
  });
  factory.reset();
  const app = wiring.build(factory);
  app.desk.submit('ada@example.com', 'Refund, please', 'refund', 'high');
  assert.deepEqual(outbox, []);
  const files = readdirSync(folder).sort();
  assert.deepEqual(files, ['practice.db', 'practice.log']);
  const log = readFileSync('practice.log', 'utf8');
  assert.equal(log, 'ada@example.com: Ticket 1: Refund, please\n');
});

test('a mode that nobody knows is refused', () => {
  assert.throws(
    () => wiring.choose({ DESKFLOW_MODE: 'practise' }),
    /not practise/,
  );
});
