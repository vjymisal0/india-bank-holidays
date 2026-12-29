import { test } from 'node:test';
import assert from 'node:assert/strict';
import { REGIONS, resolveRegion, RegionError } from '../src/regions.js';

test('REGIONS lists the 34 RBI regional offices', () => {
  assert.equal(REGIONS.length, 34);
  assert.ok(REGIONS.includes('New Delhi'));
  assert.ok(REGIONS.includes('Thiruvananthapuram'));
  assert.ok(Object.isFrozen(REGIONS));
});

test('resolveRegion: offices, aliases, states, codes', () => {
  assert.equal(resolveRegion('Mumbai'), 'Mumbai');
  assert.equal(resolveRegion('Bangalore'), 'Bengaluru');
  assert.equal(resolveRegion('  new delhi '), 'New Delhi');
  assert.equal(resolveRegion('Delhi'), 'New Delhi');
  assert.equal(resolveRegion('Maharashtra'), 'Mumbai');
  assert.equal(resolveRegion('MH'), 'Mumbai');
  assert.equal(resolveRegion('tamil nadu'), 'Chennai');
  assert.equal(resolveRegion('Trivandrum'), 'Thiruvananthapuram');
  assert.equal(resolveRegion('Navi Mumbai'), 'Belapur');
});

test('resolveRegion: unknown input throws RegionError with suggestions', () => {
  assert.throws(() => resolveRegion('Gotham'), RegionError);
  try {
    resolveRegion('Mumbay');
  } catch (e) {
    assert.ok(e instanceof RegionError);
    assert.ok(e.suggestions.includes('Mumbai'));
  }
});

test('resolveRegion: ambiguous Jammu & Kashmir asks for a city', () => {
  try {
    resolveRegion('Jammu and Kashmir');
    assert.fail('should throw');
  } catch (e) {
    assert.ok(e instanceof RegionError);
    assert.deepEqual([...e.suggestions].sort(), ['Jammu', 'Srinagar']);
  }
});

test('resolveRegion: rejects non-strings', () => {
  assert.throws(() => resolveRegion(undefined), TypeError);
});

test('resolveRegion: does not suggest unrelated offices for a short name', () => {
  assert.throws(() => resolveRegion('Pune'), (e) => e instanceof RegionError && e.suggestions.length === 0);
  assert.throws(() => resolveRegion('Kochy'), (e) => e.suggestions[0] === 'Kochi');
});
