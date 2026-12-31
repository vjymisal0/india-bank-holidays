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

test('cli: date without region reports offices with no data that year', () => {
  const r = run('2021-01-01', '--json');
  assert.equal(r.status, 0, r.stderr);
  const out = JSON.parse(r.stdout);
  assert.deepEqual(out.noData, ['Itanagar', 'Kohima', 'Vijayawada']);
  assert.ok(out.closed.length > 0);
});

test('cli: a partial year never claims to cover every region', () => {
  const sunday = run('2021-01-03');
  assert.equal(sunday.status, 0, sunday.stderr);
  assert.doesNotMatch(sunday.stdout, /everywhere/);
  assert.match(sunday.stdout, /closed in 31 of 31 RBI regions with data:/);
  assert.match(sunday.stdout, /No 2021 data for: Itanagar, Kohima, Vijayawada/);
  assert.match(run('2021-01-04').stdout, /with data/);
});

test('cli: a complete year has no noData regions', () => {
  assert.deepEqual(JSON.parse(run('2026-03-15', '--json').stdout).noData, []);
  assert.deepEqual(JSON.parse(run('2027-01-03', '--json').stdout).noData, []);
  assert.equal(run('2026-03-15').stdout.trim(), '2026-03-15: banks closed everywhere (Sunday)');
});

test('cli: date without region fails when the whole year is missing', () => {
  const r = run('2035-01-01');
  assert.equal(r.status, 1);
  assert.equal(r.stdout, '');
  assert.match(r.stderr, /No RBI bank holiday data for 2035/);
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
