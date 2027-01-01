// The wiring, tested with settings of the test's own.

import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';

import * as morning from '../src/morning.ts';
import * as storage from '../src/storage.ts';
import { outbox } from '../src/vendor/mailer.ts';
import * as wiring from '../src/wiring.ts';
import { FakeMail } from './fakes.ts';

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

test('the mail can pretend', (t) => {
  const folder = mkdtempSync(join(tmpdir(), 'deskflow-'));
  t.after(() => rmSync(folder, { recursive: true }));
  outbox.length = 0;
  const app = wiring.build({
    DESKFLOW_DB: ':memory:',
    DESKFLOW_LOG: join(folder, 'emails.log'),
    DESKFLOW_MAIL: 'pretend',
  });
  using database = app.database;
  storage.reset(database);
  app.desk.submit('ada@example.com', 'Refund, please', 'refund', 'high');
  assert.deepEqual(outbox, []);
});
