# india-bank-holidays

[![npm version](https://img.shields.io/npm/v/india-bank-holidays.svg)](https://www.npmjs.com/package/india-bank-holidays)
[![npm downloads](https://img.shields.io/npm/dm/india-bank-holidays.svg)](https://www.npmjs.com/package/india-bank-holidays)
[![CI](https://github.com/vjymisal0/india-bank-holidays/actions/workflows/ci.yml/badge.svg)](https://github.com/vjymisal0/india-bank-holidays/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

Indian **bank holidays per RBI regional office**, plus **bank working-day math**.
Zero dependencies, works offline, and the data comes straight from the
[Reserve Bank of India holiday matrix](https://www.rbi.org.in/Scripts/HolidayMatrixDisplay.aspx).

Use it wherever money moves on a date. EMI and auto-debit schedules, salary runs, cheque clearing,
NEFT/RTGS settlement estimates, loan due dates, and "funds arrive by" messages all need to know
whether banks in a given city are open.

```js
import { isBankHoliday, nextBankWorkingDay, addBankWorkingDays } from 'india-bank-holidays';

isBankHoliday('2026-03-03', 'Mumbai');           // true  (Holi)
isBankHoliday('2026-03-04', 'Mumbai');           // false (but true in Agartala)
isBankHoliday('2026-03-14', 'Chennai');          // true  (second Saturday)
nextBankWorkingDay('2026-03-30', 'Mumbai');      // '2026-04-02' (31 Mar Mahavir Jayanti, 1 Apr closing of accounts)
addBankWorkingDays('2026-03-30', 2, 'Bombay');   // '2026-04-04'
```

## Why

Bank holidays in India are not national. RBI publishes a different list for each of its 34
regional offices. Banks also close every Sunday and on the **2nd and 4th Saturday**. General
holiday libraries know only a handful of national days. For 2026, `date-holidays` lists 6 holidays
for India: no Holi, no Diwali, no Eid, and no Saturday rule. Payment code built on that will
schedule debits on days banks are shut.

## Install

```sh
npm install india-bank-holidays
```

ESM only, Node >= 18.3, browsers and edge runtimes (no Node APIs used at runtime). TypeScript types included.

## API

Dates are `'YYYY-MM-DD'` strings or `Date` objects. A `Date` is read as its **calendar date in India (IST)**,
so `new Date('2026-03-02T20:00:00Z')` is 3 March. All returned dates are `'YYYY-MM-DD'` strings.

`region` can be an RBI office name, a common alias, or a state or UT (see [Regions](#regions)).

| Function | Returns |
| --- | --- |
| `getBankHoliday(date, region)` | `{ date, region, name, type }` if banks are closed, else `null` |
| `isBankHoliday(date, region)` | `boolean` |
| `isBankWorkingDay(date, region)` | `boolean` |
| `nextBankWorkingDay(date, region)` | first working day strictly **after** `date` |
| `previousBankWorkingDay(date, region)` | last working day strictly **before** `date` |
| `addBankWorkingDays(date, n, region)` | move `n` working days; negative `n` goes back; `0` gives `date` if open, else the next working day |
| `countBankWorkingDays(from, to, region)` | working days between two dates, counting both ends |
| `listBankHolidays(year, region, { month?, includeWeekends? })` | sorted `BankHoliday[]`. RBI holidays only, unless `includeWeekends: true` |
| `resolveRegion(input)` | canonical RBI office name |
| `REGIONS` | the 34 RBI offices |
| `AVAILABLE_YEARS` | `[2020, …, 2027]` |

`type` is one of:

- `ni-act`: holiday under the Negotiable Instruments Act (the RBI list)
- `closing-of-accounts`: 1 April, when banks close their yearly accounts
- `sunday`
- `second-saturday`
- `fourth-saturday`

`name` is RBI's description for that day. On days with different festivals across states, RBI
joins them, for example `"Holi (Second Day)/Dol Jatra/Dhulandi/…"`.

```js
import { getBankHoliday, listBankHolidays, countBankWorkingDays } from 'india-bank-holidays';

getBankHoliday('2026-04-01', 'Kolkata');
// { date: '2026-04-01', region: 'Kolkata', name: 'To enable to Banks to close their yearly accounts', type: 'closing-of-accounts' }

listBankHolidays(2026, 'Karnataka', { month: 11 });
// [{ date: '2026-11-10', name: 'Diwali (Bali Pratipada)/…', … }, { date: '2026-11-27', name: 'Kanakadasa Jayanthi', … }]

countBankWorkingDays('2026-03-01', '2026-03-31', 'Mumbai'); // 19
```

### Errors (never a silent "open")

- A date in a year with no bundled data throws `BankHolidayDataError` (with `.year`). The library
  will not guess that banks are open. This includes walking past 31 Dec into a year that has no data yet.
- An unknown region throws `RegionError` with `.suggestions` (`'Mumbay'` → `['Mumbai']`).
- An invalid date (`'2026-02-30'`, `'4/3/2026'`) throws `TypeError`.

## Regions

The 34 RBI offices are Agartala, Ahmedabad, Aizawl, Belapur (Navi Mumbai), Bengaluru, Bhopal,
Bhubaneswar, Chandigarh, Chennai, Dehradun, Gangtok, Guwahati, Hyderabad, Imphal, Itanagar,
Jaipur, Jammu, Kanpur, Kochi, Kohima, Kolkata, Lucknow, Mumbai, Nagpur, New Delhi, Panaji, Patna,
Raipur, Ranchi, Shillong, Shimla, Srinagar, Thiruvananthapuram and Vijayawada.

**Aliases:**

- Bombay → Mumbai
- Bangalore → Bengaluru
- Delhi → New Delhi
- Calcutta → Kolkata
- Madras → Chennai
- Trivandrum → Thiruvananthapuram
- Cochin or Ernakulam → Kochi
- Navi Mumbai → Belapur
- Panjim → Panaji
- Gauhati → Guwahati
- Secunderabad → Hyderabad

**States and UTs** (by name or code) map to the RBI office inside them. Where a state has several
offices, the capital's office is used.

| State / UT | Office | State / UT | Office |
| --- | --- | --- | --- |
| Andhra Pradesh (AP) | Vijayawada | Maharashtra (MH) | Mumbai |
| Arunachal Pradesh (AR) | Itanagar | Manipur (MN) | Imphal |
| Assam (AS) | Guwahati | Meghalaya (ML) | Shillong |
| Bihar (BR) | Patna | Mizoram (MZ) | Aizawl |
| Chandigarh (CH) | Chandigarh | Nagaland (NL) | Kohima |
| Chhattisgarh (CG, CT) | Raipur | Odisha (OD, OR) | Bhubaneswar |
| Delhi (DL) | New Delhi | Rajasthan (RJ) | Jaipur |
| Goa (GA) | Panaji | Sikkim (SK) | Gangtok |
| Gujarat (GJ) | Ahmedabad | Tamil Nadu (TN) | Chennai |
| Himachal Pradesh (HP) | Shimla | Telangana (TS, TG) | Hyderabad |
| Jharkhand (JH) | Ranchi | Tripura (TR) | Agartala |
| Karnataka (KA) | Bengaluru | Uttar Pradesh (UP) | Lucknow |
| Kerala (KL) | Thiruvananthapuram | Uttarakhand (UK, UT) | Dehradun |
| Madhya Pradesh (MP) | Bhopal | West Bengal (WB) | Kolkata |

Jammu & Kashmir has two offices, so pass `Jammu` or `Srinagar`.

Some states and UTs have no RBI office of their own: Punjab, Haryana, Puducherry, Ladakh,
Lakshadweep, the Andaman & Nicobar Islands, and Dadra & Nagar Haveli and Daman & Diu. These are
**deliberately not mapped**, because a neighbouring office's list can be wrong for them. Pick the
office that fits your case explicitly. For example, Chandigarh is the closest list for Punjab and
Haryana, but their state holidays can differ.

## CLI

```sh
npx india-bank-holidays today --region Mumbai
npx india-bank-holidays 2026-11-10              # which regions are closed that day
npx india-bank-holidays list 2026 --region KA --month 11
npx india-bank-holidays next today --region Delhi
npx india-bank-holidays add 2026-03-30 2 --region Mumbai
```

Add `--json` for machine-readable output. Usage errors exit with code 2, and data or region errors exit with code 1.

## Data

- Source: the [RBI holiday matrix](https://www.rbi.org.in/Scripts/HolidayMatrixDisplay.aspx), bundled for **2020–2027**.
- 2027 is partial: RBI had not yet listed holidays for Belapur, Bhopal, Chandigarh and Srinagar. For those offices, 2027 lookups throw `BankHolidayDataError` until a later release adds them.
- RBI's matrix has no holidays for Itanagar, Kohima and Vijayawada in 2020–2022. Lookups for those offices and years throw `BankHolidayDataError`.
- RBI usually publishes the next year's list in late December. A new package version adds it.
- To refresh the data yourself, run:

  ```sh
  npm run fetch-data -- 2028
  ```

  The script makes 12 requests per year, 1.5 seconds apart. It fails loudly if RBI changes the
  page layout or lists an unknown region.

> **Disclaimer.** RBI and state governments sometimes announce ad hoc closures after the list is
> published, such as election days or a state mourning. This package reflects RBI's published
> matrix at the time of the release. For anything legally binding, confirm with RBI or your bank.
> The 2nd/4th Saturday rule has applied since September 2015, and all bundled years follow it.

## License

MIT. Holiday data © Reserve Bank of India, public information.

## Support

[Sponsor this project on GitHub](https://github.com/sponsors/vjymisal0) or [buy me a coffee](https://buymeacoffee.com/vjymisal0).
