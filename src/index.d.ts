/** A date as `YYYY-MM-DD`, or a `Date` (read as its calendar date in India, IST). */
export type DateInput = string | Date;

/** RBI regional office names. */
export type RbiRegion =
  | 'Agartala' | 'Ahmedabad' | 'Aizawl' | 'Belapur' | 'Bengaluru' | 'Bhopal' | 'Bhubaneswar'
  | 'Chandigarh' | 'Chennai' | 'Dehradun' | 'Gangtok' | 'Guwahati' | 'Hyderabad' | 'Imphal'
  | 'Itanagar' | 'Jaipur' | 'Jammu' | 'Kanpur' | 'Kochi' | 'Kohima' | 'Kolkata' | 'Lucknow'
  | 'Mumbai' | 'Nagpur' | 'New Delhi' | 'Panaji' | 'Patna' | 'Raipur' | 'Ranchi' | 'Shillong'
  | 'Shimla' | 'Srinagar' | 'Thiruvananthapuram' | 'Vijayawada';

export type BankHolidayType =
  | 'ni-act'
  | 'closing-of-accounts'
  | 'sunday'
  | 'second-saturday'
  | 'fourth-saturday';

export interface BankHoliday {
  /** `YYYY-MM-DD` */
  date: string;
  region: RbiRegion;
  /** RBI's description for the day (may list several regional festivals), or the weekend rule. */
  name: string;
  type: BankHolidayType;
}

export interface ListOptions {
  /** 1-12. Omit for the whole year. */
  month?: number;
  /** Also list Sundays and 2nd/4th Saturdays. Default false. */
  includeWeekends?: boolean;
}

/** The 34 RBI regional offices. */
export const REGIONS: readonly RbiRegion[];
/** Years with bundled RBI data, ascending. */
export const AVAILABLE_YEARS: readonly number[];

/** Resolve an RBI office, a city alias (Bombay, Bangalore...) or a state/UT name or code. */
export function resolveRegion(input: string): RbiRegion;
/** Normalise a date input to `YYYY-MM-DD` (IST for `Date`). Throws `TypeError` on invalid dates. */
export function toISODate(input: DateInput): string;

/** Why banks in `region` are closed on `date`, or null if they are open. */
export function getBankHoliday(date: DateInput, region: string): BankHoliday | null;
export function isBankHoliday(date: DateInput, region: string): boolean;
export function isBankWorkingDay(date: DateInput, region: string): boolean;
/** First bank working day strictly after `date`. */
export function nextBankWorkingDay(date: DateInput, region: string): string;
/** Last bank working day strictly before `date`. */
export function previousBankWorkingDay(date: DateInput, region: string): string;
/** Move `n` working days (negative moves back). `n = 0` returns `date` if open, else the next working day. */
export function addBankWorkingDays(date: DateInput, n: number, region: string): string;
/** Working days between two dates, counting both ends. */
export function countBankWorkingDays(from: DateInput, to: DateInput, region: string): number;
/** RBI holidays for a region and year, sorted by date. */
export function listBankHolidays(year: number, region: string, options?: ListOptions): BankHoliday[];

export class RegionError extends Error {
  name: 'RegionError';
  suggestions: string[];
}

/** Thrown for a year (or region in a year) with no bundled RBI data. Never a silent "open". */
export class BankHolidayDataError extends Error {
  name: 'BankHolidayDataError';
  year: number;
}
