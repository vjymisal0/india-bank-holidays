import { test } from 'node:test';
import { DATA } from '../src/data/index.js';
import assert from 'node:assert/strict';
import {
  isBankHoliday, getBankHoliday, isBankWorkingDay, nextBankWorkingDay, previousBankWorkingDay,
  addBankWorkingDays, countBankWorkingDays, listBankHolidays, AVAILABLE_YEARS,
  BankHolidayDataError, RegionError, REGIONS,
} from '../src/index.js';

test('AVAILABLE_YEARS covers 2020-2027', () => {
  assert.deepEqual(AVAILABLE_YEARS, [2020, 2021, 2022, 2023, 2024, 2025, 2026, 2027]);
});

test('getBankHoliday: weekend rules', () => {
  assert.deepEqual(getBankHoliday('2026-03-14', 'Mumbai'), {
    date: '2026-03-14', region: 'Mumbai', name: 'Second Saturday', type: 'second-saturday',
  });
  assert.equal(getBankHoliday('2026-03-28', 'Mumbai').type, 'fourth-saturday');
  assert.equal(getBankHoliday('2026-03-29', 'Mumbai').type, 'sunday');
  assert.equal(getBankHoliday('2026-03-07', 'Mumbai'), null);
});

test('getBankHoliday: RBI holidays differ by region', () => {
  const holi = getBankHoliday('2026-03-03', 'Mumbai');
  assert.equal(holi.type, 'ni-act');
  assert.match(holi.name, /Holi/);
  assert.equal(isBankHoliday('2026-03-03', 'Mumbai'), true);
  assert.equal(isBankHoliday('2026-03-04', 'Mumbai'), false);
  assert.equal(isBankHoliday('2026-03-04', 'Agartala'), true);
  assert.equal(getBankHoliday('2026-04-01', 'Mumbai').type, 'closing-of-accounts');
});

test('getBankHoliday: RBI holiday on a 3rd Saturday is still a holiday', () => {
  assert.equal(getBankHoliday('2026-03-21', 'Mumbai').type, 'ni-act');
});

test('region aliases and states work everywhere', () => {
  assert.equal(isBankHoliday('2026-03-03', 'Bombay'), true);
  assert.equal(isBankHoliday('2026-03-03', 'Maharashtra'), true);
  assert.equal(getBankHoliday('2026-03-03', 'MH').region, 'Mumbai');
  assert.throws(() => isBankHoliday('2026-03-03', 'Gotham'), RegionError);
});

test('Date inputs use the IST calendar date', () => {
  // 2026-03-02T20:00Z is 2026-03-03 01:30 IST (Holi in Mumbai).
  assert.equal(isBankHoliday(new Date('2026-03-02T20:00:00Z'), 'Mumbai'), true);
});

test('isBankWorkingDay is the inverse of isBankHoliday', () => {
  assert.equal(isBankWorkingDay('2026-03-02', 'Mumbai'), true);
  assert.equal(isBankWorkingDay('2026-03-03', 'Mumbai'), false);
});

test('nextBankWorkingDay / previousBankWorkingDay skip holiday clusters', () => {
  assert.equal(nextBankWorkingDay('2026-03-30', 'Mumbai'), '2026-04-02'); // 31 Mar holiday, 1 Apr closing
  assert.equal(nextBankWorkingDay('2026-03-21', 'Mumbai'), '2026-03-23'); // Sun in between
  assert.equal(previousBankWorkingDay('2026-04-02', 'Mumbai'), '2026-03-30');
  assert.equal(nextBankWorkingDay('2026-03-02', 'Mumbai'), '2026-03-04');
});

test('addBankWorkingDays: positive, zero and negative', () => {
  assert.equal(addBankWorkingDays('2026-03-30', 2, 'Mumbai'), '2026-04-04'); // 2 Apr, then 4 Apr (1st Saturday)
  assert.equal(addBankWorkingDays('2026-03-02', 0, 'Mumbai'), '2026-03-02');
  assert.equal(addBankWorkingDays('2026-03-03', 0, 'Mumbai'), '2026-03-04');
  assert.equal(addBankWorkingDays('2026-04-02', -1, 'Mumbai'), '2026-03-30');
  assert.throws(() => addBankWorkingDays('2026-03-02', 1.5, 'Mumbai'), TypeError);
});

test('countBankWorkingDays is inclusive of both ends', () => {
  assert.equal(countBankWorkingDays('2026-03-01', '2026-03-31', 'Mumbai'), 19);
  assert.equal(countBankWorkingDays('2026-03-02', '2026-03-02', 'Mumbai'), 1);
  assert.equal(countBankWorkingDays('2026-03-31', '2026-03-01', 'Mumbai'), 19); // order does not matter
});

test('listBankHolidays: sorted, RBI-only by default', () => {
  const march = listBankHolidays(2026, 'Mumbai', { month: 3 });
  assert.deepEqual(march.map((h) => h.date), ['2026-03-03', '2026-03-19', '2026-03-21', '2026-03-26', '2026-03-31']);
  const withWeekends = listBankHolidays(2026, 'Mumbai', { month: 3, includeWeekends: true });
  assert.equal(withWeekends.length, 12);
  assert.ok(withWeekends.every((h, i, a) => i === 0 || a[i - 1].date < h.date));
  assert.equal(listBankHolidays(2026, 'Mumbai').length, 22);
  assert.throws(() => listBankHolidays(2026, 'Mumbai', { month: 13 }), RangeError);
});

test('years without data throw instead of guessing', () => {
  assert.throws(() => isBankHoliday('2019-12-31', 'Mumbai'), BankHolidayDataError);
  assert.throws(() => listBankHolidays(2028, 'Kolkata'), BankHolidayDataError);
  assert.throws(() => nextBankWorkingDay('2027-12-31', 'Kolkata'), BankHolidayDataError);
  try {
    isBankHoliday('2028-01-04', 'Kolkata');
  } catch (e) {
    assert.equal(e.year, 2028);
  }
});

test('2026-12-23 is a holiday in Chandigarh and Kohima only', () => {
  const closed = REGIONS.filter((r) => isBankHoliday('2026-12-23', r));
  assert.deepEqual(closed, ['Chandigarh', 'Kohima']);
});

test('2027: offices whose state has not notified holidays yet throw', () => {
  // RBI's 2027 matrix had no entries for these offices when the data was fetched.
  for (const region of ['Belapur', 'Bhopal', 'Chandigarh', 'Srinagar']) {
    assert.throws(() => isBankHoliday('2027-01-26', region), BankHolidayDataError, region);
  }
  assert.equal(isBankHoliday('2027-01-26', 'Kolkata'), true);
  for (const region of ['Mumbai', 'Nagpur', 'Jammu']) assert.equal(isBankHoliday('2027-01-26', region), true, region);
  assert.equal(getBankHoliday('2027-12-25', 'Chennai').name, 'Christmas Day');
  assert.equal(nextBankWorkingDay('2026-12-31', 'Kolkata'), '2027-01-02'); // 1 Jan: New Year's Day in Kolkata
  assert.equal(nextBankWorkingDay('2026-12-31', 'New Delhi'), '2027-01-01');
});

test('every office listed for a year has holidays in it', () => {
  for (const year of AVAILABLE_YEARS) {
    for (const region of DATA[year].regions) {
      assert.ok(listBankHolidays(year, region).length > 0, `${region} ${year}`);
    }
  }
});

test('2020-2022: offices with no RBI list throw instead of reporting banks open', () => {
  for (const year of [2020, 2021, 2022]) {
    for (const region of ['Itanagar', 'Kohima', 'Vijayawada']) {
      assert.throws(() => isBankHoliday(`${year}-01-26`, region), BankHolidayDataError, `${region} ${year}`);
    }
  }
  assert.equal(isBankHoliday('2023-01-26', 'Kohima'), true);
});
