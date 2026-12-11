# india-bank-holidays — design

Date: 2026-12-11 · Status: draft for approval

## Why

Any Indian app that moves money on a date (EMI debits, salary runs, cheque clearing, NEFT/RTGS
settlement, loan due dates, delivery ETAs) needs to know whether banks are open in a given city.
The rules are: every Sunday, the 2nd and 4th Saturday (since Sept 2015), and holidays under the
Negotiable Instruments Act, which differ per state. The RBI publishes these per regional office.

On npm today, the best general package (`date-holidays`) lists only 6 Indian holidays for 2026,
with no Holi, Diwali or Eid, no state-wise list, and no Saturday rule. No package gives Indian
bank working-day math. Developers hand-code it and get it wrong.

## Goals

- Per-city bank holiday lookup from the official RBI holiday matrix, for all 34 RBI regional offices.
- Working-day math: next or previous working day, add N working days, count working days between two dates.
- Sunday and 2nd/4th Saturday rules built in.
- Zero dependencies, offline data, ESM plus `.d.ts`, Node >= 18, and it works in browsers.
- A CLI: `npx india-bank-holidays 2026-03-04 --region Mumbai`.
- A refresh script that regenerates the data from RBI, so new years can be added in minutes.

## Non-goals

- Stock exchange (NSE/BSE) holidays, or RBI payment-system (RTGS/NEFT) cut-off times.
- Automated CI data refresh in v1. The refresh is a manual script.
- Branch-level hours.

## Anti-goals

- Never return a silent `false` for a year that has no data. That would make a payment run
  on a holiday. Unknown years throw `BankHolidayDataError`.

## Approaches considered

1. **Bundled JSON scraped from RBI (chosen).** Offline, fast, deterministic and testable. The cost is
   needing a release when RBI adds a new year or an ad hoc holiday.
2. Live fetch from RBI at runtime. The data is always fresh, but RBI is an ASP.NET form with view state,
   so the fetch is slow, can break, and won't work in browsers (CORS). Rejected.
3. Rule-based (compute festival dates from the lunar calendar). Can't match RBI's state lists and ad hoc
   closures. Rejected.

## Data

- Source: `https://www.rbi.org.in/Scripts/HolidayMatrixDisplay.aspx`. It takes a POST with view state,
  `drRegionalOffice`, `drMonth` (1–12; "All Months" returns nothing) and `drYear`.
- The page gives one merged description per day (the same text even when one region is queried), so
  the script fetches "Select All" once per month (12 requests per year, 1.5 s apart). Holiday names are per day.
- Marks: `•` = NI Act holiday, `■` = banks' closing of accounts (1 April). Both mean banks are closed
  to the public, so both are stored with a `type`.
- Bundled years: 2020–2026. 2027 gets added when RBI publishes it, usually late December.
- Shape: `src/data/<year>.js` exports `{ regions: string[], holidays: { "<YYYY-MM-DD>": { name, ni?: Region[], close?: Region[] } } }`.

## API (all dates are `YYYY-MM-DD` strings or `Date`, read as the IST calendar date)

```js
import {
  isBankHoliday, getBankHoliday, isBankWorkingDay,
  nextBankWorkingDay, previousBankWorkingDay, addBankWorkingDays,
  countBankWorkingDays, listBankHolidays, resolveRegion, REGIONS, AVAILABLE_YEARS,
} from 'india-bank-holidays';

isBankHoliday('2026-03-04', 'Mumbai');           // boolean
getBankHoliday('2026-03-14', 'Mumbai');          // { date, region, name: 'Second Saturday', type: 'second-saturday' } | null
nextBankWorkingDay('2026-03-04', 'Kolkata');     // '2026-03-05'
addBankWorkingDays('2026-03-02', 3, 'Delhi');    // skips holidays and weekends
countBankWorkingDays('2026-03-01', '2026-03-31', 'Chennai'); // inclusive of both ends
listBankHolidays(2026, 'Bengaluru', { month: 3 });
resolveRegion('Bangalore');                      // 'Bengaluru'; also takes states such as 'Maharashtra' -> 'Mumbai'
```

- `type` is one of `ni-act`, `closing-of-accounts`, `sunday`, `second-saturday`, `fourth-saturday`.
- Region input: an RBI office name, a common alias (Bombay, Bangalore, Delhi, Trivandrum and
  others), or a state or UT name or code that maps to its primary RBI office. The mapping is
  documented in the README. An unknown region throws `RegionError` with suggestions.

## CLI

`india-bank-holidays <date> [--region X]`, `india-bank-holidays list <year> [--region X] [--month N]`,
`india-bank-holidays next <date> --region X`. Prints plain text, or JSON with `--json`.

## Tests

`node --test`: the parser against saved RBI HTML fixtures, the Saturday rules, known 2026
holidays, working-day math across holiday clusters (Holi, Diwali), region aliases, and
unknown-year errors.

## Release

A new repo `vjymisal0/india-bank-holidays` with the same layout as `ifsc-code-validator` (ESM src
plus hand-written `.d.ts`, `node --test`, MIT). Creating the GitHub repo and publishing to npm wait
for your explicit go-ahead.

## Builder's calls

- Primary RBI office per state where a state has several (Maharashtra → Mumbai, UP → Lucknow).
- The README carries a disclaimer: RBI can announce ad hoc closures, such as election days, after
  publication. Update the package or check RBI.
