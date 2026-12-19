/**
 * Configuration for the ApplyFirst crawler.
 *
 * LOCATION_SCOPE is the single switch for geography:
 *   "US"       — crawl every US job (default; launch scope, Bay Area as a filter on the site)
 *   "BAY_AREA" — crawl Bay Area jobs only
 * Change this one value and the whole pipeline follows. No other file
 * hard-codes a geography.
 */

export type LocationScope = 'US' | 'BAY_AREA';

function env(name: string, fallback: string): string {
  const v = process.env[name];
  return v !== undefined && v !== '' ? v : fallback;
}

export const config = {
  databaseUrl: env('DATABASE_URL', ''),
  locationScope: (env('LOCATION_SCOPE', 'US').toUpperCase() === 'BAY_AREA'
    ? 'BAY_AREA'
    : 'US') as LocationScope,
  /** Freshness window in days. 2 is the brand promise. */
  windowDays: Number(env('WINDOW_DAYS', '2')) || 2,
  crawlConcurrency: Number(env('CRAWL_CONCURRENCY', '8')) || 8,
  applyVerifyTimeoutMs: Number(env('APPLY_VERIFY_TIMEOUT_MS', '10000')) || 10000,
  userAgent: env(
    'USER_AGENT',
    'ApplyFirstBot/1.0 (+https://applyfirst.co)',
  ),
};

if (!config.databaseUrl) {
  throw new Error(
    'DATABASE_URL is required. Copy .env.example to .env and fill it in.',
  );
}

/** US states: abbreviation -> full name. Used for location parsing. */
export const US_STATES: Record<string, string> = {
  AL: 'Alabama', AK: 'Alaska', AZ: 'Arizona', AR: 'Arkansas', CA: 'California',
  CO: 'Colorado', CT: 'Connecticut', DE: 'Delaware', DC: 'District of Columbia',
  FL: 'Florida', GA: 'Georgia', HI: 'Hawaii', ID: 'Idaho', IL: 'Illinois',
  IN: 'Indiana', IA: 'Iowa', KS: 'Kansas', KY: 'Kentucky', LA: 'Louisiana',
  ME: 'Maine', MD: 'Maryland', MA: 'Massachusetts', MI: 'Michigan',
  MN: 'Minnesota', MS: 'Mississippi', MO: 'Missouri', MT: 'Montana',
  NE: 'Nebraska', NV: 'Nevada', NH: 'New Hampshire', NJ: 'New Jersey',
  NM: 'New Mexico', NY: 'New York', NC: 'North Carolina', ND: 'North Dakota',
  OH: 'Ohio', OK: 'Oklahoma', OR: 'Oregon', PA: 'Pennsylvania',
  RI: 'Rhode Island', SC: 'South Carolina', SD: 'South Dakota',
  TN: 'Tennessee', TX: 'Texas', UT: 'Utah', VT: 'Vermont', VA: 'Virginia',
  WA: 'Washington', WV: 'West Virginia', WI: 'Wisconsin', WY: 'Wyoming',
};

/**
 * Bay Area = the nine-county region. We match on city names (plus the
 * phrase "San Francisco Bay Area"). Add a city here and it is Bay Area
 * everywhere in the pipeline.
 */
export const BAY_AREA_CITIES = new Set([
  'san francisco', 'san jose', 'oakland', 'berkeley', 'palo alto',
  'mountain view', 'sunnyvale', 'santa clara', 'cupertino', 'redwood city',
  'menlo park', 'san mateo', 'fremont', 'hayward', 'milpitas', 'los altos',
  'los gatos', 'saratoga', 'campbell', 'union city', 'newark', 'dublin',
  'pleasanton', 'livermore', 'san ramon', 'walnut creek', 'concord',
  'richmond', 'san rafael', 'novato', 'napa', 'santa rosa', 'petaluma',
  'fairfield', 'vallejo', 'san bruno', 'daly city', 'south san francisco',
  'burlingame', 'foster city', 'belmont', 'san carlos', 'atherton',
  'los altos hills', 'mountain house', 'emeryville', 'albany', 'el cerrito',
  'orinda', 'lafayette', 'danville', 'alameda', 'san leandro', 'castro valley',
]);

/** Country names/patterns that prove a location is NOT in the US. */
export const NON_US_COUNTRY_PATTERNS: Array<[RegExp, string]> = [
  [/\b(united kingdom|uk|england|london|manchester|edinburgh)\b/i, 'United Kingdom'],
  [/\b(canada|toronto|vancouver|montreal|ottawa|calgary)\b/i, 'Canada'],
  [/\b(india|bengaluru|bangalore|mumbai|delhi|hyderabad|pune|chennai)\b/i, 'India'],
  [/\b(germany|berlin|munich|hamburg)\b/i, 'Germany'],
  [/\b(france|paris|lyon)\b/i, 'France'],
  [/\b(netherlands|amsterdam)\b/i, 'Netherlands'],
  [/\b(spain|madrid|barcelona)\b/i, 'Spain'],
  [/\b(italy|milan|rome)\b/i, 'Italy'],
  [/\b(israel|tel aviv|yokneam|haifa)\b/i, 'Israel'],
  [/\b(singapore)\b/i, 'Singapore'],
  [/\b(australia|sydney|melbourne)\b/i, 'Australia'],
  [/\b(japan|tokyo|osaka)\b/i, 'Japan'],
  [/\b(south korea|seoul)\b/i, 'South Korea'],
  [/\b(brazil|são paulo|sao paulo)\b/i, 'Brazil'],
  [/\b(mexico|mexico city|guadalajara)\b/i, 'Mexico'],
  [/\b(ireland|dublin)\b/i, 'Ireland'],
  [/\b(switzerland|zurich|geneva)\b/i, 'Switzerland'],
  [/\b(sweden|stockholm)\b/i, 'Sweden'],
  [/\b(poland|warsaw|krakow)\b/i, 'Poland'],
  [/\b(portugal|lisbon)\b/i, 'Portugal'],
];
