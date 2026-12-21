#!/usr/bin/env node
import { parseArgs } from 'node:util';
import { readFileSync } from 'node:fs';
import {
  REGIONS, getBankHoliday, nextBankWorkingDay, addBankWorkingDays, listBankHolidays, toISODate,
  resolveRegion, AVAILABLE_YEARS, BankHolidayDataError,
} from '../src/index.js';

const USAGE = `india-bank-holidays — Indian bank holidays per RBI regional office

Usage:
  india-bank-holidays <date|today> [--region <city|state>]   Is the bank open? (all regions if no --region)
  india-bank-holidays list <year> --region <r> [--month N] [--all]
  india-bank-holidays next <date|today> --region <r>         Next bank working day
  india-bank-holidays add <date|today> <n> --region <r>      Add n bank working days

Options:
  --region, -r   RBI office, city alias (Bombay, Bangalore) or state (Maharashtra, KA)
  --month, -m    1-12 (list only)
  --all          Include Sundays and 2nd/4th Saturdays (list only)
  --json         JSON output
  --help, -h     Show this help
  --version, -v  Show the version

Data: RBI holiday matrix, years ${AVAILABLE_YEARS[0]}-${AVAILABLE_YEARS.at(-1)}.`;

class UsageError extends Error {}

const day = (s) => (s === 'today' ? toISODate(new Date()) : s);

function needRegion(region) {
  if (!region) throw new UsageError('This command needs --region <city|state>');
  return region;
}

// RBI can publish a year for some offices first, so one office without data must not hide the rest.
function checkAllRegions(date) {
  const closed = [];
  const noData = [];
  for (const region of REGIONS) {
    try {
      const h = getBankHoliday(date, region);
      if (h) closed.push(h);
    } catch (e) {
      if (!(e instanceof BankHolidayDataError) || !AVAILABLE_YEARS.includes(e.year)) throw e;
      noData.push(region);
    }
  }
  return { closed, noData };
}

function main(argv) {
  const { values: opts, positionals: pos } = parseArgs({
    args: argv,
    allowPositionals: true,
    options: {
      region: { type: 'string', short: 'r' },
      month: { type: 'string', short: 'm' },
      all: { type: 'boolean' },
      json: { type: 'boolean' },
      help: { type: 'boolean', short: 'h' },
      version: { type: 'boolean', short: 'v' },
    },
  });
  const print = (data, text) => console.log(opts.json ? JSON.stringify(data, null, 2) : text);

  if (opts.version) {
    const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
    return console.log(pkg.version);
  }
  if (opts.help || pos.length === 0) return console.log(USAGE);

  const [cmd, ...rest] = pos;
  switch (cmd) {
    case 'list': {
      const year = Number(rest[0]);
      if (!Number.isInteger(year)) throw new UsageError('list needs a year, e.g. list 2026');
      const month = opts.month === undefined ? undefined : Number(opts.month);
      const list = listBankHolidays(year, needRegion(opts.region), { month, includeWeekends: opts.all });
      return print(list, list.map((h) => `${h.date}  ${h.name}`).join('\n') || 'No bank holidays.');
    }
    case 'next': {
      if (!rest[0]) throw new UsageError('next needs a date');
      const d = nextBankWorkingDay(day(rest[0]), needRegion(opts.region));
      return print({ date: d }, d);
    }
    case 'add': {
      const n = Number(rest[1]);
      if (!rest[0] || !Number.isInteger(n)) throw new UsageError('add needs a date and a whole number, e.g. add 2026-03-02 3');
      const d = addBankWorkingDays(day(rest[0]), n, needRegion(opts.region));
      return print({ date: d }, d);
    }
    default: {
      const date = toISODate(day(cmd));
      if (opts.region) {
        const h = getBankHoliday(date, opts.region);
        const region = resolveRegion(opts.region);
        return print(
          { date, region, open: h === null, holiday: h },
          h ? `${date} ${region}: banks CLOSED (${h.name})` : `${date} ${region}: banks open`,
        );
      }
      const { closed, noData } = checkAllRegions(date);
      const known = REGIONS.length - noData.length;
      const scope = `RBI regions${noData.length ? ' with data' : ''}`;
      let text = closed.length === 0
        ? `${date}: banks open in all ${known} ${scope}`
        : closed.length === REGIONS.length && closed.every((h) => h.name === closed[0].name)
          ? `${date}: banks closed everywhere (${closed[0].name})`
          : `${date}: banks closed in ${closed.length} of ${known} ${scope}:\n` +
            closed.map((h) => `  ${h.region.padEnd(20)} ${h.name}`).join('\n');
      if (noData.length) text += `\nNo ${date.slice(0, 4)} data yet for: ${noData.join(', ')}`;
      return print({ date, closed, noData }, text);
    }
  }
}

try {
  main(process.argv.slice(2));
} catch (e) {
  const usage = e instanceof UsageError || e?.code?.startsWith?.('ERR_PARSE_ARGS');
  console.error(`india-bank-holidays: ${e.message}`);
  if (usage) console.error('Run with --help for usage.');
  process.exit(usage ? 2 : 1);
}
