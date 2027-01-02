// The programs, started the way a person starts them.

import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { type TestContext, test } from 'node:test';

// An empty folder, only for this test.
function emptyFolder(t: TestContext): string {
  const folder = mkdtempSync(join(tmpdir(), 'deskflow-'));
  t.after(() => rmSync(folder, { recursive: true }));
  return folder;
}

// Start a program in this folder, and give back what it prints.
function run(
  folder: string,
  mode: string,
  program: string,
  ...words: string[]
): string {
  const file = join(import.meta.dirname, '../src', program);
  return execFileSync(process.execPath, [file, ...words], {
    cwd: folder,
    env: { ...process.env, DESKFLOW_MODE: mode, DESKFLOW_STOPPED: '' },
    encoding: 'utf8',
    stdio: 'pipe',
  });
}

test('the demo runs to its end without a file', (t) => {
  const folder = emptyFolder(t);
  const printed = run(folder, 'test', 'main.ts');
  assert.match(printed, /Sent: email 0, chat 0, SMS 0, push 0\n$/);
  assert.deepEqual(readdirSync(folder), []);
});

test('the programs work one after another in practice', (t) => {
  const folder = emptyFolder(t);
  run(folder, 'practice', 'main.ts');
  const report = run(folder, 'practice', 'daily.ts', 'turns');
  assert.equal(
    report,
    'Open tickets\n  Technical: 1, late 0, soon 0\nSent: email 0, chat 0, SMS 0, push 0\n',
  );
  const page = run(folder, 'practice', 'answer.ts', '2', 'Try it again.');
  assert.match(page, /waiting for the customer/);
  const files = readdirSync(folder).sort();
  assert.deepEqual(files, ['practice.db', 'practice.log']);
});

test('an agent opens a ticket for a customer', (t) => {
  const folder = emptyFolder(t);
  run(folder, 'practice', 'main.ts');
  const page = run(
    folder,
    'practice',
    'new.ts',
    'ben@example.com',
    'I forgot my password',
    'password',
    'normal',
  );
  assert.match(page, /Ticket 3: I forgot my password/);
  assert.match(page, /within 4 h/);
});

test('a template opens a ticket for every address', (t) => {
  const folder = emptyFolder(t);
  run(folder, 'practice', 'main.ts');
  const both = ['ben@example.com', 'ada@example.com'];
  const pages = run(folder, 'practice', 'repeat.ts', 'password', ...both);
  assert.match(pages, /Ticket 3: I forgot my password\n/);
  assert.match(pages, /Ticket 4: I forgot my password\n/);
  run(folder, 'practice', 'daily.ts', 'turns');
  const third = run(folder, 'practice', 'look.ts', '3', 'customer', 'Grace');
  const fourth = run(folder, 'practice', 'look.ts', '4', 'customer', 'Omar');
  assert.match(third, /  customer  Ben, ben@example\.com\n$/);
  assert.match(fourth, /  customer  Ada, ada@example\.com\n$/);
});

test('a closed ticket is repeated as a new one', (t) => {
  const folder = emptyFolder(t);
  run(folder, 'practice', 'main.ts');
  const page = run(folder, 'practice', 'repeat.ts', '1', 'ben@example.com');
  assert.match(page, /Ticket 3: Refund for order 1042\n/);
  assert.match(page, /agent     nobody yet/);
  assert.match(page, /status    open/);
});

test('a business customer gets one more step', (t) => {
  const folder = emptyFolder(t);
  run(folder, 'practice', 'main.ts');
  const both = ['ben@example.com', 'ada@example.com'];
  const pages = run(folder, 'practice', 'repeat.ts', 'password', ...both);
  assert.equal(pages.split('Call back in an hour').length, 2);
  assert.match(pages, /step 4    Call back in an hour\nSent: /);
});

test('the overview reads the tickets of the desk', (t) => {
  const folder = emptyFolder(t);
  run(folder, 'practice', 'main.ts');
  const printed = run(folder, 'practice', 'overview.ts');
  assert.match(printed, /    slow      1\n/);
});

test('a page names the customer only on request', (t) => {
  const folder = emptyFolder(t);
  run(folder, 'practice', 'main.ts');
  const page = run(folder, 'practice', 'look.ts', '2');
  assert.match(page, /^Ticket 2: The app is slow\n/);
  assert.doesNotMatch(page, /Ben/);
  const more = run(folder, 'practice', 'look.ts', '2', 'customer', 'Omar');
  assert.equal(more, `${page}  customer  Ben, ben@example.com\n`);
});

for (const word of ['customer', 'greeting']) {
  test(`another agent gets no ${word}`, (t) => {
    const folder = emptyFolder(t);
    run(folder, 'practice', 'main.ts');
    const printed = run(folder, 'practice', 'look.ts', '2', word, 'Mia');
    const refused = `  ${word}  you may not see this customer\n`;
    assert.ok(printed.endsWith(refused), printed);
    assert.doesNotMatch(printed, /Ben/);
  });
}

test('an agent gets the first words of an answer', (t) => {
  const folder = emptyFolder(t);
  run(folder, 'practice', 'main.ts');
  const printed = run(folder, 'practice', 'look.ts', '2', 'greeting', 'Omar');
  assert.match(printed, /  greeting  Hello Ben,\n$/);
});

test('a look at a ticket changes nothing', (t) => {
  const folder = emptyFolder(t);
  run(folder, 'practice', 'main.ts');
  const call = ['ada@example.com', 'The app is slow', 'slow', 'normal'];
  run(folder, 'practice', 'new.ts', ...call);
  const first = run(folder, 'practice', 'look.ts', '3');
  const second = run(folder, 'practice', 'look.ts', '3');
  assert.match(first, /  status    open\n/);
  assert.equal(second, first);
});

test('a new customer is on the list', (t) => {
  const folder = emptyFolder(t);
  run(folder, 'practice', 'main.ts');
  const cleo = ['Cleo', 'cleo@example.com'];
  const printed = run(folder, 'practice', 'signup.ts', ...cleo);
  assert.equal(printed, 'Cleo is on the list: cleo@example.com\n');
  const call = ['cleo@example.com', 'I cannot log in', 'login', 'normal'];
  const page = run(folder, 'practice', 'new.ts', ...call);
  assert.match(page, /^Ticket 3: I cannot log in\n/);
});

test('three more hours are on the page', (t) => {
  const folder = emptyFolder(t);
  run(folder, 'practice', 'main.ts');
  const page = run(folder, 'practice', 'later.ts', '2', '3h');
  assert.match(page, /  answer    within 27 h\n/);
});

test('the hours in the place of the ticket change nothing', (t) => {
  const folder = emptyFolder(t);
  run(folder, 'practice', 'main.ts');
  const before = run(folder, 'practice', 'look.ts', '2');
  const swapped = () => run(folder, 'practice', 'later.ts', '3h', '2');
  assert.throws(swapped, /3h is not the number/);
  assert.equal(run(folder, 'practice', 'look.ts', '2'), before);
});

test('an outage gives every open ticket more time', (t) => {
  const folder = emptyFolder(t);
  run(folder, 'practice', 'main.ts');
  const call = ['ada@example.com', 'The app crashes', 'crash', 'urgent'];
  run(folder, 'practice', 'new.ts', ...call);
  const printed = run(folder, 'practice', 'outage.ts', '2h');
  assert.equal(printed, 'Tickets with a new deadline: 2\n');
  const page = run(folder, 'practice', 'look.ts', '3');
  assert.match(page, /  answer    within 3 h\n/);
});

test('a minus stops the outage before any ticket changes', (t) => {
  const folder = emptyFolder(t);
  run(folder, 'practice', 'main.ts');
  const before = run(folder, 'practice', 'look.ts', '2');
  assert.throws(
    () => run(folder, 'practice', 'outage.ts', '-2h'),
    /-2 is not/,
  );
  assert.equal(run(folder, 'practice', 'look.ts', '2'), before);
});

test('two finished tickets are closed with one command', (t) => {
  const folder = emptyFolder(t);
  run(folder, 'practice', 'main.ts');
  const call = ['ada@example.com', 'I cannot log in', 'login', 'normal'];
  run(folder, 'practice', 'new.ts', ...call);
  const printed = run(folder, 'practice', 'close.ts', '2', '3');
  assert.ok(printed.startsWith('Ticket 2 is closed\nTicket 3 is closed\n'));
});

test('a ticket that comes back has an agent again', (t) => {
  const folder = emptyFolder(t);
  run(folder, 'practice', 'main.ts');
  const page = run(folder, 'practice', 'reopen.ts', '1', 'Omar');
  assert.match(page, / {2}agent {5}Omar\n/);
  const report = run(folder, 'practice', 'daily.ts', 'turns');
  assert.match(report, / {2}Billing: 1,/);
});

test('a customer who writes back is heard', (t) => {
  const folder = emptyFolder(t);
  run(folder, 'practice', 'main.ts');
  run(folder, 'practice', 'answer.ts', '2', 'Try it again.');
  const page = run(folder, 'practice', 'receive.ts', '2', 'It is slow.');
  assert.match(page, / {2}status {4}in progress\n/);
  assert.doesNotMatch(page, /waits for/);
});

test('a ticket on hold goes on when the customer writes', (t) => {
  const folder = emptyFolder(t);
  run(folder, 'practice', 'main.ts');
  const held = run(folder, 'practice', 'hold.ts', '2', 'Fast Hosting');
  assert.match(held, / {2}status {4}on hold\n {2}waits for Fast Hosting\n/);
  const page = run(folder, 'practice', 'receive.ts', '2', 'It is slow.');
  assert.match(page, / {2}status {4}in progress\n/);
  assert.doesNotMatch(page, /waits for/);
});

test('the morning starts only if somebody picks a way', (t) => {
  const folder = emptyFolder(t);
  run(folder, 'practice', 'main.ts');
  const both = ['ben@example.com', 'ada@example.com'];
  run(folder, 'practice', 'repeat.ts', 'password', ...both);
  for (const words of [[], ['Grace']]) {
    const start = () => run(folder, 'practice', 'daily.ts', ...words);
    assert.throws(start, /turns or fewest/);
  }
  assert.match(run(folder, 'practice', 'look.ts', '3'), /nobody yet/);
  const printed = run(folder, 'practice', 'daily.ts', 'fewest');
  assert.match(printed, /^Ticket 3: Grace\nTicket 4: Mia\n/);
});

test('a refund waits for the person who decides', (t) => {
  const folder = emptyFolder(t);
  run(folder, 'practice', 'main.ts');
  let printed = run(folder, 'practice', 'refund.ts', '1', '20', 'Omar');
  assert.match(printed, /^Ticket 1, 20 euros: Omar decides\n/);
  printed = run(folder, 'practice', 'refund.ts', '1', '900', 'Omar');
  assert.match(printed, /^Ticket 1, 900 euros: Theo decides\n/);
});

test('no ticket goes up right after the demo', (t) => {
  const folder = emptyFolder(t);
  run(folder, 'practice', 'main.ts');
  const printed = run(folder, 'practice', 'escalate.ts');
  assert.equal(printed, 'Sent: email 0, chat 0, SMS 0, push 0\n');
});
