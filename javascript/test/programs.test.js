// The programs, started the way a person starts them.

import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';

// An empty folder, only for this test.
function emptyFolder(t) {
  const folder = mkdtempSync(join(tmpdir(), 'deskflow-'));
  t.after(() => rmSync(folder, { recursive: true }));
  return folder;
}

// Start a program in this folder, and give back what it prints.
function run(folder, mode, program, ...words) {
  const file = join(import.meta.dirname, '../src', program);
  return execFileSync(process.execPath, [file, ...words], {
    cwd: folder,
    env: { ...process.env, DESKFLOW_MODE: mode },
    encoding: 'utf8',
  });
}

test('the demo runs to its end without a file', (t) => {
  const folder = emptyFolder(t);
  const printed = run(folder, 'test', 'main.js');
  assert.match(printed, /Emails sent: 0\n$/);
  assert.deepEqual(readdirSync(folder), []);
});
