// Pure parser for one month of RBI's holiday matrix page
// (https://www.rbi.org.in/Scripts/HolidayMatrixDisplay.aspx). No network access here.

const MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august',
  'september', 'october', 'november', 'december'];

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };

function decode(s) {
  return s
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&([a-z]+);/gi, (m, n) => ENTITIES[n.toLowerCase()] ?? m);
}

const text = (html) => decode(html.replace(/<[^>]*>/g, '')).replace(/\s+/g, ' ').trim();

const cells = (rowHtml) => [...rowHtml.matchAll(/<t[hd]\b[^>]*>([\s\S]*?)<\/t[hd]>/gi)].map((m) => m[1]);

/**
 * @typedef {{ day: number, region: string, type: 'ni-act' | 'closing-of-accounts' }} MatrixEntry
 * @param {string} html one month of the RBI holiday page
 * @returns {{ year: number | null, month: number | null, regions: string[], entries: MatrixEntry[], descriptions: Map<number, string> }}
 */
export function parseMatrix(html) {
  const start = html.indexOf('class="tablebgforholiday"');
  if (start === -1) throw new Error('RBI page has no holiday matrix table');
  const end = html.indexOf('</table>', start);
  const matrix = html.slice(start, end);

  const result = { year: null, month: null, regions: [], entries: [], descriptions: new Map() };
  if (/There are no holidays/i.test(matrix)) return result;

  const rows = matrix.split(/<tr\b/i).slice(1);
  const header = cells(rows[0]).map(text);
  const title = /^([A-Za-z]+)\s+(\d{4})$/.exec(header[0] ?? '');
  if (!title || !MONTHS.includes(title[1].toLowerCase())) {
    throw new Error(`Unexpected holiday matrix header "${header[0]}"`);
  }
  result.month = MONTHS.indexOf(title[1].toLowerCase()) + 1;
  result.year = Number(title[2]);
  const days = header.slice(1).map(Number);
  if (days.some((d) => !Number.isInteger(d) || d < 1 || d > 31)) {
    throw new Error(`Unexpected day columns: ${header.slice(1).join(',')}`);
  }

  for (const row of rows.slice(1)) {
    const tds = cells(row);
    if (tds.length === 0) continue;
    const region = text(tds[0]);
    result.regions.push(region);
    tds.slice(1).forEach((cell, i) => {
      let type = null;
      if (/Closing of Accounts/i.test(cell)) type = 'closing-of-accounts';
      else if (/Negotiable Instruments Act/i.test(cell)) type = 'ni-act';
      if (type) result.entries.push({ day: days[i], region, type });
    });
  }

  const descAt = html.indexOf('Holiday Description', end);
  if (descAt !== -1) {
    const descTable = html.slice(descAt, html.indexOf('</table>', descAt));
    for (const row of descTable.split(/<tr\b/i).slice(1)) {
      const [name, day] = cells(row).map(text);
      if (name && /^\d+$/.test(day ?? '')) result.descriptions.set(Number(day), name);
    }
  }
  return result;
}
