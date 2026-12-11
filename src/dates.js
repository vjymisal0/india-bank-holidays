// Calendar-date helpers. All dates are plain `YYYY-MM-DD` strings so that
// results never depend on the machine's time zone.

const ISO_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const IST_OFFSET_MS = 330 * 60 * 1000; // Asia/Kolkata is UTC+05:30, no DST.

const pad = (n) => String(n).padStart(2, '0');

function fromUTCDate(d) {
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
}

function toUTCDate(iso) {
  const [, y, m, d] = ISO_RE.exec(iso);
  return new Date(Date.UTC(Number(y), Number(m) - 1, Number(d)));
}

/**
 * Normalise a date input to `YYYY-MM-DD`.
 * A `Date` is read as its calendar date in India (IST); a string must be a real `YYYY-MM-DD` date.
 * @param {string | Date} input
 * @returns {string}
 */
export function toISODate(input) {
  if (input instanceof Date) {
    const t = input.getTime();
    if (Number.isNaN(t)) throw new TypeError('Invalid Date');
    return fromUTCDate(new Date(t + IST_OFFSET_MS));
  }
  if (typeof input !== 'string') {
    throw new TypeError(`Expected a YYYY-MM-DD string or a Date, got ${typeof input}`);
  }
  const s = input.trim();
  if (!ISO_RE.test(s) || fromUTCDate(toUTCDate(s)) !== s) {
    throw new TypeError(`Invalid date "${input}": expected a real calendar date as YYYY-MM-DD`);
  }
  return s;
}

/**
 * @param {string} iso YYYY-MM-DD
 * @param {number} n days to add (may be negative)
 * @returns {string}
 */
export function addDays(iso, n) {
  const d = toUTCDate(iso);
  d.setUTCDate(d.getUTCDate() + n);
  return fromUTCDate(d);
}

/**
 * Weekly bank closures in India: every Sunday, and the 2nd and 4th Saturday of each month
 * (in force since September 2015).
 * @param {string} iso YYYY-MM-DD
 * @returns {'sunday' | 'second-saturday' | 'fourth-saturday' | null}
 */
export function weekendType(iso) {
  const d = toUTCDate(iso);
  const dow = d.getUTCDay();
  if (dow === 0) return 'sunday';
  if (dow === 6) {
    const nth = Math.ceil(d.getUTCDate() / 7);
    if (nth === 2) return 'second-saturday';
    if (nth === 4) return 'fourth-saturday';
  }
  return null;
}
