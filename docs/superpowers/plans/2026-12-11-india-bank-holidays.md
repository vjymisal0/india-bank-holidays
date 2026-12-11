# india-bank-holidays Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A zero-dependency npm package for Indian bank holidays per RBI regional office, with working-day math and a CLI.

**Architecture:** A build-time script scrapes the RBI holiday matrix (per region and month) into `src/data/<year>.js`. The runtime library combines that data with the Sunday and 2nd/4th Saturday rules. Region input is normalised through an alias and state map.

**Tech Stack:** Node >= 18, ESM, hand-written `.d.ts`, `node --test`, no dependencies.

**Spec:** `docs/superpowers/specs/2026-12-11-india-bank-holidays-design.md`

## Global Constraints

- Zero runtime dependencies. `"type": "module"`, `"engines": { "node": ">=18" }`, MIT, author `vjymisal0`.
- Dates in and out are `YYYY-MM-DD`. A `Date` input is read as its Asia/Kolkata calendar date.
- A year missing from data throws `BankHolidayDataError`. It never returns a silent false.
- Holiday `type` values: `ni-act`, `closing-of-accounts`, `sunday`, `second-saturday`, `fourth-saturday`.
- Bundled years: 2020–2026.

## Review Focus

- Invalid date strings (`2026-02-30`, `26-3-4`): expect a `TypeError`, not a rollover to March. Test in Task 1.
- A `Date` at 23:00 UTC is the next day in IST: expect the IST date. Test in Task 1.
- `addBankWorkingDays` with n = 0 or negative: 0 returns the start date if it is a working day, otherwise the next one; a negative n walks backwards. Test in Task 4.
- Mixed-case or space-padded region input (`'  new delhi '`): expect it to resolve. Test in Task 2.
- `nextBankWorkingDay` walking past Dec 31 into a year with no data: expect it to throw `BankHolidayDataError`. Test in Task 4.

---

### Task 1: Date helpers and weekend rules
**Files:** create `package.json`, `.gitignore`, `src/dates.js`; test `test/dates.test.js`
**Produces:** `toISODate(input: string|Date): string` (throws `TypeError`), `addDays(iso, n): string`, `weekendType(iso): 'sunday'|'second-saturday'|'fourth-saturday'|null`
- [ ] Tests: `weekendType('2026-03-14')==='second-saturday'`, `('2026-03-28')==='fourth-saturday'`, `('2026-03-07')===null`, `('2026-03-15')==='sunday'`; `toISODate(new Date('2026-03-03T20:00:00Z'))==='2026-03-04'`; `toISODate('2026-02-30')` throws a TypeError.
- [ ] Implement it, run `node --test`, then commit.

### Task 2: Regions
**Files:** create `src/regions.js`; test `test/regions.test.js`
**Produces:** `REGIONS: readonly string[]` (34 RBI offices, exact RBI spelling), `resolveRegion(input: string): string`, `class RegionError extends Error { suggestions: string[] }`
- [ ] Tests: `resolveRegion('Bangalore')==='Bengaluru'`, `('  new delhi ')==='New Delhi'`, `('Maharashtra')==='Mumbai'`, `('MH')==='Mumbai'`, `('Trivandrum')==='Thiruvananthapuram'`; `('Gotham')` throws a `RegionError`.
- [ ] Implement it with a lowercase key map (offices, aliases, state names, and state codes). Run the tests, then commit.

### Task 3: RBI scraper and data
**Files:** create `scripts/parse-rbi.js` (pure), `scripts/fetch-rbi.mjs` (network), `src/data/20XX.js`, `src/data/index.js`; test `test/parse-rbi.test.js` with the fixture `test/fixtures/rbi-2026-03-all.html`
**Produces:** `parseMatrix(html): { year, month, entries: [{ day, region, type }] , descriptions: Map<day,string> }`; data modules `export default { 'YYYY-MM-DD': { Region: [name, type] } }`; `src/data/index.js` exports `DATA: Record<number, object>`
- [ ] Tests on the fixture: March 2026, Agartala has an `ni-act` holiday on day 4 and on day 21, with the description for day 4 starting `Holi/Holi 2nd Day`.
- [ ] Implement the parser. The fetch loop runs per region and per month with a 700 ms delay, and fresh view state comes from a GET per request. Run it for 2020–2026, then commit.

### Task 4: Public API
**Files:** create `src/index.js`, `src/index.d.ts`; test `test/api.test.js`
**Consumes:** Tasks 1–3. **Produces:** the spec API, `BankHolidayDataError`, `AVAILABLE_YEARS`.
- [ ] Tests: the `getBankHoliday('2026-03-14','Mumbai').type==='second-saturday'`; an RBI holiday from the data is true; `nextBankWorkingDay` skips a Sat+Sun+holiday cluster; `addBankWorkingDays(d,0)` and negative n; `countBankWorkingDays` is inclusive; `listBankHolidays(2026,'Mumbai',{month:3})` is sorted and includes weekends only with `{ includeWeekends: true }` (default false); year 2019 throws `BankHolidayDataError`.
- [ ] Implement it, run the tests, then commit.

### Task 5: CLI, README, LICENSE
**Files:** create `bin/cli.js`, `README.md`, `LICENSE`; test `test/cli.test.js`
- [ ] Tests: spawn the CLI with `2026-03-14 --region Mumbai --json` and expect `type` `second-saturday`; for `list 2026 --region Mumbai --month 3` expect exit 0.
- [ ] Implement it. The README covers the API, the region map, the data source and refresh steps, and the disclaimer. Then commit.
