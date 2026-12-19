/**
 * Location parsing and scope matching.
 *
 * ATS location strings are free text: "San Francisco, CA", "US, CA, Santa
 * Clara", "Remote", "10 Locations", "San Francisco, CA | New York, NY".
 * We parse them into a structured form and decide, per the configured
 * LOCATION_SCOPE, whether the job belongs in the crawl.
 *
 * Honesty rule: a location we cannot parse is NEVER silently treated as a
 * match. In US scope an unparseable location is kept only when nothing in
 * the string proves it is outside the US (the board is a US employer's
 * board, and the Apply link is still verified); it is stored with
 * locationVerified = false. In BAY_AREA scope an unparseable location is
 * dropped — we cannot confirm it is Bay Area.
 */

import { BAY_AREA_CITIES, NON_US_COUNTRY_PATTERNS, US_STATES } from './config.js';
import type { LocationScope } from './config.js';
import type { ParsedLocation } from './types.js';

const STATE_NAMES = new Map(
  Object.entries(US_STATES).map(([code, name]) => [name.toLowerCase(), code]),
);

export function parseLocation(raw: string | null | undefined): ParsedLocation {
  const empty: ParsedLocation = {
    city: null, state: null, stateCode: null, country: null, remote: false,
    isUs: false, isNonUs: false, isBayArea: false, unverified: true,
  };
  if (!raw) return empty;
  const text = raw.trim();
  if (!text) return empty;

  const lower = text.toLowerCase();
  const remote = /\bremote\b/i.test(text);

  // Non-US proof first: a known foreign country/city anywhere in the string.
  for (const [pattern, country] of NON_US_COUNTRY_PATTERNS) {
    if (pattern.test(text)) {
      return { ...empty, country, isNonUs: true, remote, unverified: false };
    }
  }

  // US proof: a state abbreviation ("CA", "NY") or full state name, or the
  // words United States / USA / U.S.
  let stateCode: string | null = null;
  let state: string | null = null;
  const abbrMatch = text.match(/\b([A-Z]{2})\b/g);
  if (abbrMatch) {
    for (const abbr of abbrMatch) {
      if (US_STATES[abbr]) { stateCode = abbr; state = US_STATES[abbr]; break; }
    }
  }
  if (!stateCode) {
    for (const [name, code] of STATE_NAMES) {
      if (lower.includes(name)) { stateCode = code; state = US_STATES[code]; break; }
    }
  }
  const mentionsUs = /\b(united states|usa|u\.s\.a?\.?)\b/i.test(text);

  // City: the first segment that is not geography noise. ATS strings put
  // the country/state first ("US, CA, Santa Clara") as often as the city
  // ("San Francisco, CA"), so we skip country, state and "Remote" segments.
  // A full state name is only treated as noise after the first segment —
  // "New York, NY" is a city, not a state.
  const segments = text.split(/[|,;•]/).map((s) => s.trim()).filter(Boolean);
  const isGeoNoise = (seg: string, index: number): boolean => {
    const l = seg.toLowerCase();
    if (l === 'us' || l === 'usa' || l === 'united states' || l === 'u.s.' || l === 'united states of america') return true;
    if (/^remote$/i.test(seg)) return true;
    if (seg.length === 2 && US_STATES[seg.toUpperCase()]) return true;
    if (index > 0 && STATE_NAMES.has(l)) return true;
    return false;
  };
  const citySegment = segments.find(
    (s, i) => !isGeoNoise(s, i) && !/^\d+\s+locations?$/i.test(s),
  );
  const cityCandidate = (citySegment ?? '')
    .replace(/^\s*remote\s*[-–]?\s*/i, '')
    .replace(/\s*\(.*?\)\s*/g, '')
    .trim();
  const city = cityCandidate ? cityCandidate : null;

  const isBayArea =
    lower.includes('san francisco bay area') ||
    (city !== null && BAY_AREA_CITIES.has(city.toLowerCase()));

  // "10 Locations" / "Multiple Locations" style strings: unparseable.
  if (/^\s*\d+\s+locations?\s*$/i.test(text) || /^multiple locations$/i.test(text)) {
    return { ...empty, remote, unverified: true };
  }

  const isUs = stateCode !== null || mentionsUs || remote;
  return {
    city,
    state,
    stateCode,
    country: isUs ? 'United States' : null,
    remote,
    isUs,
    isNonUs: false,
    isBayArea,
    unverified: !isUs,
  };
}

/**
 * Does a parsed location belong in the configured scope?
 * - US: yes when the location is proven US, or when it is unparseable but
 *   nothing proves it is outside the US (kept, flagged unverified).
 * - BAY_AREA: yes only when the location is proven Bay Area.
 */
export function matchesScope(parsed: ParsedLocation, scope: LocationScope): boolean {
  if (parsed.isNonUs) return false;
  if (scope === 'BAY_AREA') return parsed.isBayArea;
  return parsed.isUs || parsed.unverified;
}

/** "San Francisco" -> "san-francisco" for landing-page URLs. */
export function slugifyCity(city: string): string {
  return city
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}
