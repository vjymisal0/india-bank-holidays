import { toISODate, addDays, weekendType } from './dates.js';
import { REGIONS, resolveRegion, RegionError } from './regions.js';
import { DATA } from './data/index.js';

export { REGIONS, resolveRegion, RegionError, toISODate };

/** Years with bundled RBI data, ascending. */
export const AVAILABLE_YEARS = Object.freeze(Object.keys(DATA).map(Number).sort((a, b) => a - b));

/** Thrown when the requested year (or region in that year) has no bundled RBI data. */
export class BankHolidayDataError extends Error {
  /**
   * @param {string} message
   * @param {number} year
   */
  constructor(message, year) {
    super(message);
    this.name = 'BankHolidayDataError';
    this.year = year;
  }
}

const WEEKEND_NAMES = {
  sunday: 'Sunday',
  'second-saturday': 'Second Saturday',
  'fourth-saturday': 'Fourth Saturday',
};

// Longest stretch of consecutive bank holidays we will walk before assuming bad data.
const MAX_WALK = 60;

function yearData(year, region) {
  const data = DATA[year];
  if (!data) {
    throw new BankHolidayDataError(
      `No RBI bank holiday data for ${year} (available: ${AVAILABLE_YEARS.join(', ')}). ` +
        'Update india-bank-holidays, or check https://www.rbi.org.in/Scripts/HolidayMatrixDisplay.aspx',
      year,
    );
  }
  if (region && !data.regions.includes(region)) {
    throw new BankHolidayDataError(`RBI published no ${year} holiday list for ${region}`, year);
  }
  return data;
}

function lookup(iso, region) {
  const data = yearData(Number(iso.slice(0, 4)), region);
  const h = data.holidays[iso];
  if (h) {
    if (h.ni?.includes(region)) return { date: iso, region, name: h.name, type: 'ni-act' };
    if (h.close?.includes(region)) return { date: iso, region, name: h.name, type: 'closing-of-accounts' };
  }
  const w = weekendType(iso);
  return w ? { date: iso, region, name: WEEKEND_NAMES[w], type: w } : null;
}

/**
 * Why banks in `region` are closed on `date`, or null if they are open.
 * @param {string | Date} date
 * @param {string} region RBI office, city alias, or state
 */
export function getBankHoliday(date, region) {
  return lookup(toISODate(date), resolveRegion(region));
}

/** @param {string | Date} date @param {string} region */
export function isBankHoliday(date, region) {
  return getBankHoliday(date, region) !== null;
}

/** @param {string | Date} date @param {string} region */
export function isBankWorkingDay(date, region) {
  return getBankHoliday(date, region) === null;
}

function step(iso, region, dir) {
  let d = iso;
  for (let i = 0; i < MAX_WALK; i++) {
    d = addDays(d, dir);
    if (lookup(d, region) === null) return d;
  }
  throw new Error(`No bank working day within ${MAX_WALK} days of ${iso} in ${region}`);
}

/** First bank working day strictly after `date`. */
export function nextBankWorkingDay(date, region) {
  return step(toISODate(date), resolveRegion(region), 1);
}

/** Last bank working day strictly before `date`. */
export function previousBankWorkingDay(date, region) {
  return step(toISODate(date), resolveRegion(region), -1);
}

/**
 * Move `n` bank working days from `date` (negative `n` moves back).
 * With n = 0, returns `date` if it is a working day, otherwise the next working day.
 * @param {string | Date} date
 * @param {number} n integer
 * @param {string} region
 * @returns {string}
 */
export function addBankWorkingDays(date, n, region) {
  if (!Number.isInteger(n)) throw new TypeError(`n must be an integer, got ${n}`);
  const r = resolveRegion(region);
  let d = toISODate(date);
  if (n === 0) return lookup(d, r) === null ? d : step(d, r, 1);
  const dir = n > 0 ? 1 : -1;
  for (let i = 0; i < Math.abs(n); i++) d = step(d, r, dir);
  return d;
}

/**
 * Number of bank working days between two dates, counting both ends. Order does not matter.
 * @returns {number}
 */
export function countBankWorkingDays(from, to, region) {
  const r = resolveRegion(region);
  let a = toISODate(from);
  let b = toISODate(to);
  if (a > b) [a, b] = [b, a];
  let count = 0;
  for (let d = a; d <= b; d = addDays(d, 1)) if (lookup(d, r) === null) count++;
  return count;
}

/**
 * Bank holidays for a region in a year, sorted by date.
 * @param {number} year
 * @param {string} region
 * @param {{ month?: number, includeWeekends?: boolean }} [options]
 */
export function listBankHolidays(year, region, options = {}) {
  const { month, includeWeekends = false } = options;
  if (!Number.isInteger(year)) throw new TypeError(`year must be an integer, got ${year}`);
  if (month !== undefined && !(Number.isInteger(month) && month >= 1 && month <= 12)) {
    throw new RangeError(`month must be 1-12, got ${month}`);
  }
  const r = resolveRegion(region);
  yearData(year, r);
  const pad = (n) => String(n).padStart(2, '0');
  let d = `${year}-${pad(month ?? 1)}-01`;
  const end = month ? addDays(month === 12 ? `${year + 1}-01-01` : `${year}-${pad(month + 1)}-01`, -1) : `${year}-12-31`;
  const out = [];
  for (; d <= end; d = addDays(d, 1)) {
    const h = lookup(d, r);
    if (h && (includeWeekends || h.type === 'ni-act' || h.type === 'closing-of-accounts')) out.push(h);
  }
  return out;
}
