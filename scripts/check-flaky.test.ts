import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import * as path from 'node:path';
import { test } from 'node:test';

// Playwright's JSON reporter wrote the saved results, for a small example spec run with 2 retries.
// Only their `config` part was removed. To record new ones, run a spec where one test fails until
// its last retry (flaky), always fails (failed), or never fails (passed) in Firefox only.
function checkFlaky(fileName: string) {
  const file = path.join(__dirname, 'saved-results', fileName);
  const { status, stdout, stderr } = spawnSync(
    'npm',
    ['run', '--silent', 'check:flaky', '--', file],
    { cwd: path.join(__dirname, '..'), encoding: 'utf-8' }
  );
  return { status, output: stdout + stderr };
}

test('fails on a flaky test, and names the test and its browser', () => {
  const { status, output } = checkFlaky('flaky.json');

  assert.equal(status, 1, output);
  assert.match(output, /1 test\(s\) passed only after retries/);
  assert.match(output, /Login > shows an error for a wrong password \[firefox\] \(3 attempts\)/);
});

test('passes when every test passed the first time', () => {
  const { status, output } = checkFlaky('passed.json');

  assert.equal(status, 0, output);
  assert.match(output, /No flaky tests detected/);
});

// The test run itself already fails on these.
test('does not report a test that failed every attempt as flaky', () => {
  const { status, output } = checkFlaky('failed.json');

  assert.equal(status, 0, output);
  assert.match(output, /No flaky tests detected/);
});
