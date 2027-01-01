// The wiring, tested with settings of the test's own.

import assert from 'node:assert/strict';
import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';

import * as morning from '../src/morning.js';
import * as storage from '../src/storage.js';
import { outbox } from '../src/vendor/mailer.js';
import * as wiring from '../src/wiring.js';
import { FakeMail } from './fakes.js';

test('the desk and the morning use the same parts', (t) => {
  const folder = mkdtempSync(join(tmpdir(), 'deskflow-'));
  t.after(() => rmSync(folder, { recursive: true }));
  const log = join(folder, 'emails.log');
  const mail = new FakeMail();
  const app = wiring.build(
    { DESKFLOW_DB: ':memory:', DESKFLOW_LOG: log },
    mail.send,
  );
  using database = app.database;
  storage.reset(database);
  const number = app.desk.submit(
    'ada@example.com',
    'Refund, please',
    'refund',
    'high',
  );
  app.desk.assign(number, 'Grace');
  morning.remind(app.tickets, app.send);
  assert.deepEqual(readFileSync(log, 'utf8').trimEnd().split('\n'), [
    'ada@example.com: Ticket 1: Refund, please',
    'grace@example.com: Ticket 1 is yours',
    'grace@example.com: Your open tickets',
  ]);
  assert.equal(mail.sent.length, 3);
});

test('a closed ticket is in no morning email', (t) => {
  const folder = mkdtempSync(join(tmpdir(), 'deskflow-'));
  t.after(() => rmSync(folder, { recursive: true }));
  const mail = new FakeMail();
  const app = wiring.build(
    { DESKFLOW_LOG: join(folder, 'emails.log') },
    mail.send,
  );
  using database = app.database;
  storage.reset(database);
  const number = app.desk.submit(
    'ada@example.com',
    'Refund, please',
    'refund',
    'high',
  );
  app.desk.assign(number, 'Grace');
  app.desk.close(number);
  mail.sent.length = 0;
  morning.remind(app.tickets, app.send);
  assert.deepEqual(mail.sent, []);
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
  const settings = {
    DESKFLOW_MODE: 'practice',
    DESKFLOW_DB: 'deskflow.db',
  };
  const app = wiring.build(settings);
  using database = app.database;
  storage.reset(database);
  app.desk.submit('ada@example.com', 'Refund, please', 'refund', 'high');
  assert.deepEqual(outbox, []);
  const files = readdirSync(folder).sort();
  assert.deepEqual(files, ['practice.db', 'practice.log']);
});

test('a mode that nobody knows is refused', () => {
  assert.throws(
    () => wiring.build({ DESKFLOW_MODE: 'practise' }),
    /not practise/,
  );
});
