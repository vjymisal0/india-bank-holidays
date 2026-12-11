import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseMatrix } from '../scripts/parse-rbi.js';

const fixture = (name) => readFileSync(new URL(`./fixtures/${name}`, import.meta.url), 'utf8');

test('parseMatrix: March 2026 header, regions and NI Act cells', () => {
  const m = parseMatrix(fixture('rbi-2026-03-all.html'));
  assert.equal(m.year, 2026);
  assert.equal(m.month, 3);
  assert.equal(m.regions.length, 34);
  const agartala = m.entries.filter((e) => e.region === 'Agartala').map((e) => [e.day, e.type]);
  assert.deepEqual(agartala, [[4, 'ni-act'], [21, 'ni-act']]);
  assert.match(m.descriptions.get(4), /^Holi\/Holi 2nd Day/);
  assert.equal(m.descriptions.get(20), 'Eid-Ul-Fitr (Ramzan)');
});

test('parseMatrix: April 2026 closing of accounts', () => {
  const m = parseMatrix(fixture('rbi-2026-04-all.html'));
  assert.equal(m.month, 4);
  const apr1 = m.entries.filter((e) => e.day === 1);
  assert.ok(apr1.length > 20);
  assert.ok(apr1.some((e) => e.region === 'Mumbai' && e.type === 'closing-of-accounts'));
});

test('parseMatrix: "no holidays" page gives no entries', () => {
  const html = '<table class="tablebgforholiday"><tr><td>There are no holidays in All Months 2025</td></tr></table>';
  const m = parseMatrix(html);
  assert.deepEqual(m.entries, []);
});

test('parseMatrix: throws on a page it cannot read', () => {
  assert.throws(() => parseMatrix('<html>maintenance</html>'), /holiday matrix/);
});
