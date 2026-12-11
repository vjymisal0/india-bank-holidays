import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const CLI = fileURLToPath(new URL('../bin/cli.js', import.meta.url));
const run = (...args) => spawnSync(process.execPath, [CLI, ...args], { encoding: 'utf8' });

test('cli: date + region as JSON', () => {
  const r = run('2026-03-14', '--region', 'Mumbai', '--json');
  assert.equal(r.status, 0, r.stderr);
  const out = JSON.parse(r.stdout);
  assert.equal(out.open, false);
  assert.equal(out.holiday.type, 'second-saturday');
});

test('cli: open day in plain text', () => {
  const r = run('2026-03-02', '--region', 'Bombay');
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /open/i);
});

test('cli: date without region lists closed regions', () => {
  const r = run('2026-03-04', '--json');
  assert.equal(r.status, 0, r.stderr);
  const out = JSON.parse(r.stdout);
  assert.ok(out.closed.some((h) => h.region === 'Agartala'));
  assert.ok(!out.closed.some((h) => h.region === 'Mumbai'));
});

test('cli: list, next and add', () => {
  const list = run('list', '2026', '--region', 'Mumbai', '--month', '3');
  assert.equal(list.status, 0, list.stderr);
  assert.match(list.stdout, /2026-03-03/);
  assert.equal(run('next', '2026-03-30', '--region', 'Mumbai').stdout.trim(), '2026-04-02');
  assert.equal(run('add', '2026-03-30', '2', '--region', 'Mumbai').stdout.trim(), '2026-04-04');
});

test('cli: errors exit non-zero with a message', () => {
  const r = run('2026-03-02', '--region', 'Gotham');
  assert.equal(r.status, 1);
  assert.match(r.stderr, /Unknown region/);
  const bad = run('next', '2026-03-02');
  assert.equal(bad.status, 2);
  assert.match(bad.stderr, /--region/);
});
