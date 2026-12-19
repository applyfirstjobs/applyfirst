/**
 * Job queries for the website. Read-only, parameterized, window-aware.
 *
 * Every listing query enforces the freshness window in SQL
 * (first_posted_at >= now - 2 days) so an expired job can never render,
 * even if a purge run was missed.
 */

import { query } from './db';
import { slugify } from './format';

export interface Job {
  id: number;
  slug: string;
  company: string;
  ats: string;
  title: string;
  apply_url: string;
  first_posted_at: string;
  first_posted_estimated: boolean;
  first_seen_at: string;
  location_raw: string;
  city: string | null;
  state: string | null;
  country: string | null;
  remote: boolean;
  is_bay_area: boolean;
  location_verified: boolean;
  department: string | null;
  team: string | null;
  workplace_type: string | null;
  employment_type: string | null;
  salary_text: string | null;
  description_html: string | null;
}

export const WINDOW_DAYS = 2;

export interface ListFilters {
  days?: 1 | 2;
  q?: string;
  scope?: 'us' | 'bay-area';
  company?: string;
  role?: string;
  city?: string;
  limit?: number;
  offset?: number;
}

/** Title keywords for role landing pages. Keep literal — no synonyms. */
export const ROLES: Record<string, { label: string; keywords: string[] }> = {
  'product-manager': { label: 'Product Manager', keywords: ['product manager', 'product management'] },
  'software-engineer': { label: 'Software Engineer', keywords: ['software engineer', 'software developer'] },
  'data-scientist': { label: 'Data Scientist', keywords: ['data scientist'] },
  'data-engineer': { label: 'Data Engineer', keywords: ['data engineer'] },
  'machine-learning-engineer': { label: 'Machine Learning Engineer', keywords: ['machine learning', 'ml engineer'] },
  'engineering-manager': { label: 'Engineering Manager', keywords: ['engineering manager'] },
  designer: { label: 'Designer', keywords: ['designer', 'product design'] },
  marketing: { label: 'Marketing', keywords: ['marketing'] },
  sales: { label: 'Sales', keywords: ['sales', 'account executive'] },
  operations: { label: 'Operations', keywords: ['operations'] },
  finance: { label: 'Finance', keywords: ['finance', 'financial'] },
  legal: { label: 'Legal', keywords: ['legal', 'counsel'] },
};

/** Top metros for landing pages. Bay Area is the launch filter, not the limit. */
export const TOP_CITIES: Array<{ slug: string; label: string; match: string[] }> = [
  { slug: 'san-francisco', label: 'San Francisco', match: ['San Francisco'] },
  { slug: 'san-jose', label: 'San Jose', match: ['San Jose'] },
  { slug: 'oakland', label: 'Oakland', match: ['Oakland'] },
  { slug: 'new-york', label: 'New York', match: ['New York'] },
  { slug: 'seattle', label: 'Seattle', match: ['Seattle'] },
  { slug: 'austin', label: 'Austin', match: ['Austin'] },
  { slug: 'los-angeles', label: 'Los Angeles', match: ['Los Angeles'] },
  { slug: 'chicago', label: 'Chicago', match: ['Chicago'] },
  { slug: 'boston', label: 'Boston', match: ['Boston'] },
  { slug: 'denver', label: 'Denver', match: ['Denver'] },
  { slug: 'remote', label: 'Remote', match: [] },
];

const JOB_COLUMNS = `
  id, slug, company, ats, title, apply_url,
  first_posted_at, first_posted_estimated, first_seen_at,
  location_raw, city, state, country, remote, is_bay_area, location_verified,
  department, team, workplace_type, employment_type, salary_text, description_html
`;

export async function listJobs(filters: ListFilters = {}): Promise<{ jobs: Job[]; total: number }> {
  const days = filters.days === 1 ? 1 : 2;
  const limit = Math.min(filters.limit ?? 100, 200);
  const offset = filters.offset ?? 0;

  const where: string[] = [`first_posted_at >= now() - interval '${days} days'`];
  const params: unknown[] = [];

  if (filters.scope === 'bay-area') where.push('is_bay_area = true');
  if (filters.company) {
    params.push(filters.company);
    where.push(`company = $${params.length}`);
  }
  if (filters.role && ROLES[filters.role]) {
    const kws = ROLES[filters.role].keywords;
    const ors = kws.map((k) => {
      params.push(`%${k}%`);
      return `lower(title) LIKE $${params.length}`;
    });
    where.push(`(${ors.join(' OR ')})`);
  }
  if (filters.city) {
    const cityEntry = TOP_CITIES.find((c) => c.slug === filters.city);
    if (cityEntry) {
      if (cityEntry.slug === 'remote') {
        where.push('remote = true');
      } else {
        const ors = cityEntry.match.map((m) => {
          params.push(m);
          return `city = $${params.length}`;
        });
        where.push(`(${ors.join(' OR ')})`);
      }
    }
  }
  if (filters.q) {
    params.push(`%${filters.q.toLowerCase()}%`);
    const i = params.length;
    where.push(`(lower(title) LIKE $${i} OR lower(company) LIKE $${i} OR lower(location_raw) LIKE $${i})`);
  }

  const whereSql = where.join(' AND ');
  const [jobs, countRows] = await Promise.all([
    query<Job>(
      `SELECT ${JOB_COLUMNS} FROM jobs WHERE ${whereSql}
       ORDER BY first_posted_at DESC LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
      [...params, limit, offset],
    ),
    query<{ count: string }>(
      `SELECT count(*)::text AS count FROM jobs WHERE ${whereSql}`,
      params,
    ),
  ]);

  return { jobs, total: Number(countRows[0]?.count ?? 0) };
}

export async function getJobBySlug(slug: string): Promise<Job | null> {
  const rows = await query<Job>(
    `SELECT ${JOB_COLUMNS} FROM jobs WHERE slug = $1 AND first_posted_at >= now() - interval '${WINDOW_DAYS} days' LIMIT 1`,
    [slug],
  );
  return rows[0] ?? null;
}

export interface CompanySummary {
  company: string;
  slug: string;
  count: number;
}

export async function listCompanies(): Promise<CompanySummary[]> {
  const rows = await query<{ company: string; count: string }>(
    `SELECT company, count(*)::text AS count FROM jobs
     WHERE first_posted_at >= now() - interval '${WINDOW_DAYS} days'
     GROUP BY company ORDER BY count DESC, company ASC`,
  );
  return rows.map((r) => ({
    company: r.company,
    slug: slugify(r.company),
    count: Number(r.count),
  }));
}

export async function getCounts(): Promise<{ d1: number; d2: number }> {
  const [d1, d2] = await Promise.all([
    query<{ count: string }>(
      `SELECT count(*)::text AS count FROM jobs WHERE first_posted_at >= now() - interval '1 days'`,
    ),
    query<{ count: string }>(
      `SELECT count(*)::text AS count FROM jobs WHERE first_posted_at >= now() - interval '2 days'`,
    ),
  ]);
  return { d1: Number(d1[0]?.count ?? 0), d2: Number(d2[0]?.count ?? 0) };
}

/** Distinct cities with live jobs, for the location filter. */
export async function listCities(): Promise<string[]> {
  const rows = await query<{ city: string }>(
    `SELECT DISTINCT city FROM jobs
     WHERE first_posted_at >= now() - interval '${WINDOW_DAYS} days'
       AND city IS NOT NULL ORDER BY city ASC LIMIT 100`,
  );
  return rows.map((r) => r.city);
}
