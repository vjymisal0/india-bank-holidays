# Changelog

## 1.1.4

- Added 2027 bank holidays for Belapur, Bhopal, Chandigarh and Srinagar. 2027 now covers all 34 RBI offices.
- Updated 2027 holiday names to match RBI's current list.

## 1.1.3

- Fixed Itanagar, Kohima and Vijayawada reporting banks open on every weekday holiday in 2020-2022. RBI's matrix has no holidays for them in those years, so lookups now throw `BankHolidayDataError`.
- `RegionError` no longer suggests unrelated offices for short names such as `Pune`.

## 1.1.2

- Added the 23 December 2026 holiday that RBI now lists for Chandigarh and Kohima.
- Added 2027 bank holidays for Mumbai, Nagpur and Jammu. Belapur, Bhopal, Chandigarh and Srinagar are still
  not listed by RBI.
- Updated 2027 holiday names to match RBI's current list.

## 1.1.1

- Fixed the CLI failing for every 2027 date when no `--region` is given. It now reports the offices that
  have data and names the ones that do not. The JSON output lists those offices in a new `noData` array.

## 1.1.0

- Added 2027 bank holidays for 27 of the 34 RBI offices. RBI has not yet listed 2027 holidays for
  Mumbai, Belapur, Nagpur, Bhopal, Chandigarh, Jammu and Srinagar; lookups for those offices in 2027
  throw `BankHolidayDataError` instead of reporting banks open.
- `fetch-data` leaves out offices with no holidays in the fetched year.

## 1.0.3

- Ship CHANGELOG.md in the npm package.
- LICENSE and README follow the package standard (License, then Support last).

## 1.0.2

- Set the npm `author` field to Vijay Misal (https://github.com/vjymisal0).

## 1.0.1

- Added GitHub Sponsors and Buy Me a Coffee funding links.
- Added `package-lock.json` so the release audit runs against pinned dependencies.
- First release published from CI with npm provenance.

## 1.0.0

- Bank holidays per RBI regional office for 2020–2026, scraped from the RBI holiday matrix.
- City, alias and state lookup that resolves to the right RBI regional office.
- 2nd and 4th Saturday rules and IST date helpers.
- Bank working-day API: check a date, find the next or previous working day, add working days.
- CLI and TypeScript types.
