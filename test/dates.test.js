import { test } from 'node:test';
import assert from 'node:assert/strict';
import { toISODate, addDays, weekendType } from '../src/dates.js';

test('weekendType: Sundays and 2nd/4th Saturdays', () => {
  assert.equal(weekendType('2026-03-14'), 'second-saturday');
  assert.equal(weekendType('2026-03-28'), 'fourth-saturday');
  assert.equal(weekendType('2026-03-07'), null); // 1st Saturday
  assert.equal(weekendType('2026-03-21'), null); // 3rd Saturday
  assert.equal(weekendType('2026-05-30'), null); // 5th Saturday
  assert.equal(weekendType('2026-03-15'), 'sunday');
  assert.equal(weekendType('2026-03-16'), null);
});

test('toISODate: Date is read as the Asia/Kolkata calendar date', () => {
  assert.equal(toISODate(new Date('2026-03-03T20:00:00Z')), '2026-03-04');
  assert.equal(toISODate(new Date('2026-03-03T18:29:59Z')), '2026-03-03');
});

test('toISODate: accepts valid YYYY-MM-DD strings', () => {
  assert.equal(toISODate('2024-02-29'), '2024-02-29');
  assert.equal(toISODate(' 2026-03-04 '), '2026-03-04');
});

test('toISODate: rejects impossible or malformed dates', () => {
  for (const bad of ['2026-02-30', '2025-02-29', '26-3-4', '2026/03/04', '', 'abc']) {
    assert.throws(() => toISODate(bad), TypeError, bad);
  }
  assert.throws(() => toISODate(new Date('nope')), TypeError);
  assert.throws(() => toISODate(42), TypeError);
});

test('addDays crosses month and year boundaries', () => {
  assert.equal(addDays('2026-02-28', 1), '2026-03-01');
  assert.equal(addDays('2026-12-31', 1), '2027-01-01');
  assert.equal(addDays('2026-01-01', -1), '2025-12-31');
});
