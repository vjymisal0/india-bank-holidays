// RBI publishes bank holidays per regional office. Region names below match RBI's spelling.

/** The 34 RBI regional offices whose holiday lists are bundled. */
export const REGIONS = Object.freeze([
  'Agartala', 'Ahmedabad', 'Aizawl', 'Belapur', 'Bengaluru', 'Bhopal', 'Bhubaneswar',
  'Chandigarh', 'Chennai', 'Dehradun', 'Gangtok', 'Guwahati', 'Hyderabad', 'Imphal',
  'Itanagar', 'Jaipur', 'Jammu', 'Kanpur', 'Kochi', 'Kohima', 'Kolkata', 'Lucknow',
  'Mumbai', 'Nagpur', 'New Delhi', 'Panaji', 'Patna', 'Raipur', 'Ranchi', 'Shillong',
  'Shimla', 'Srinagar', 'Thiruvananthapuram', 'Vijayawada',
]);

const ALIASES = {
  bombay: 'Mumbai',
  bangalore: 'Bengaluru',
  bengalore: 'Bengaluru',
  delhi: 'New Delhi',
  'new-delhi': 'New Delhi',
  calcutta: 'Kolkata',
  madras: 'Chennai',
  trivandrum: 'Thiruvananthapuram',
  cochin: 'Kochi',
  ernakulam: 'Kochi',
  'navi mumbai': 'Belapur',
  'cbd belapur': 'Belapur',
  panjim: 'Panaji',
  gauhati: 'Guwahati',
  bhubaneshwar: 'Bhubaneswar',
  secunderabad: 'Hyderabad',
};

// States and UTs whose RBI office sits inside them. For states with several offices the
// capital's office is used. States without an office of their own are left out on purpose:
// RBI's list for a neighbouring office would be wrong for them.
const STATES = {
  'andhra pradesh': ['AP', 'Vijayawada'],
  'arunachal pradesh': ['AR', 'Itanagar'],
  assam: ['AS', 'Guwahati'],
  bihar: ['BR', 'Patna'],
  chandigarh: ['CH', 'Chandigarh'],
  chhattisgarh: ['CG', 'Raipur'],
  goa: ['GA', 'Panaji'],
  gujarat: ['GJ', 'Ahmedabad'],
  'himachal pradesh': ['HP', 'Shimla'],
  jharkhand: ['JH', 'Ranchi'],
  karnataka: ['KA', 'Bengaluru'],
  kerala: ['KL', 'Thiruvananthapuram'],
  'madhya pradesh': ['MP', 'Bhopal'],
  maharashtra: ['MH', 'Mumbai'],
  manipur: ['MN', 'Imphal'],
  meghalaya: ['ML', 'Shillong'],
  mizoram: ['MZ', 'Aizawl'],
  nagaland: ['NL', 'Kohima'],
  odisha: ['OD', 'Bhubaneswar'],
  orissa: ['OR', 'Bhubaneswar'],
  rajasthan: ['RJ', 'Jaipur'],
  sikkim: ['SK', 'Gangtok'],
  'tamil nadu': ['TN', 'Chennai'],
  telangana: ['TS', 'Hyderabad'],
  tripura: ['TR', 'Agartala'],
  'uttar pradesh': ['UP', 'Lucknow'],
  uttarakhand: ['UK', 'Dehradun'],
  'west bengal': ['WB', 'Kolkata'],
  'nct of delhi': ['DL', 'New Delhi'],
};

const EXTRA_CODES = { CT: 'Raipur', TG: 'Hyderabad', UT: 'Dehradun' };

// Places that map to more than one office: the caller must pick.
const AMBIGUOUS = {
  'jammu and kashmir': ['Jammu', 'Srinagar'],
  'jammu & kashmir': ['Jammu', 'Srinagar'],
  jk: ['Jammu', 'Srinagar'],
};

const norm = (s) => s.trim().toLowerCase().replace(/\s+/g, ' ');

const LOOKUP = new Map();
for (const r of REGIONS) LOOKUP.set(norm(r), r);
for (const [k, v] of Object.entries(ALIASES)) LOOKUP.set(k, v);
for (const [name, [code, office]] of Object.entries(STATES)) {
  LOOKUP.set(name, office);
  LOOKUP.set(code.toLowerCase(), office);
}
for (const [code, office] of Object.entries(EXTRA_CODES)) LOOKUP.set(code.toLowerCase(), office);

export class RegionError extends Error {
  /**
   * @param {string} message
   * @param {string[]} suggestions
   */
  constructor(message, suggestions) {
    super(message);
    this.name = 'RegionError';
    this.suggestions = suggestions;
  }
}

function distance(a, b) {
  const prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let diag = prev[0];
    prev[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const tmp = prev[j];
      prev[j] = Math.min(prev[j] + 1, prev[j - 1] + 1, diag + (a[i - 1] === b[j - 1] ? 0 : 1));
      diag = tmp;
    }
  }
  return prev[b.length];
}

/**
 * Resolve an RBI office name, a common city alias, or a state/UT name or code to an RBI office.
 * @param {string} input
 * @returns {string} one of REGIONS
 */
export function resolveRegion(input) {
  if (typeof input !== 'string') {
    throw new TypeError(`Region must be a string, got ${typeof input}`);
  }
  const key = norm(input);
  const hit = LOOKUP.get(key);
  if (hit) return hit;
  if (AMBIGUOUS[key]) {
    throw new RegionError(
      `"${input}" has more than one RBI office; pass one of: ${AMBIGUOUS[key].join(', ')}`,
      [...AMBIGUOUS[key]],
    );
  }
  // Allow about one typo per three letters, so short names do not match unrelated offices.
  const maxDistance = Math.min(3, Math.floor(key.length / 3));
  const suggestions = [...new Set(
    [...LOOKUP.entries()]
      .map(([k, office]) => ({ office, d: distance(key, k) }))
      .filter(({ d }) => d <= maxDistance)
      .sort((a, b) => a.d - b.d)
      .map(({ office }) => office),
  )].slice(0, 3);
  throw new RegionError(
    `Unknown region "${input}". Use an RBI office (${REGIONS.slice(0, 3).join(', ')}, ...), a city alias or a state.` +
      (suggestions.length ? ` Did you mean: ${suggestions.join(', ')}?` : ''),
    suggestions,
  );
}
