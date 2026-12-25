/**
 * Job queries for the website. Read-only, parameterized, window-aware.
 *
 * Every listing query enforces the freshness window in SQL
 * (first_posted_at >= now - WINDOW_DAYS) so an expired job can never render,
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

export const WINDOW_DAYS = 7;

export interface ListFilters {
  days?: 1 | 2 | 7;
  q?: string;
  scope?: 'us' | 'bay-area';
  company?: string;
  role?: string;
  city?: string;
  state?: string;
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
  'project-manager': { label: 'Project Manager', keywords: ['project manager', 'program manager'] },
  'business-analyst': { label: 'Business Analyst', keywords: ['business analyst'] },
  'qa-engineer': { label: 'QA Engineer', keywords: ['qa engineer', 'quality assurance', 'sdet'] },
  devops: { label: 'DevOps Engineer', keywords: ['devops', 'site reliability', 'sre'] },
  'human-resources': { label: 'Human Resources', keywords: ['human resources', 'people operations', 'hr business partner'] },
  recruiter: { label: 'Recruiter', keywords: ['recruiter', 'talent acquisition'] },
  retail: { label: 'Retail', keywords: ['retail', 'store manager', 'sales associate', 'cashier'] },
  healthcare: { label: 'Healthcare', keywords: ['healthcare', 'clinical', 'medical assistant', 'patient'] },
  nurse: { label: 'Nurse', keywords: ['nurse', 'nursing', 'rn '] },
  'customer-service': { label: 'Customer Service', keywords: ['customer service', 'customer support', 'customer success'] },
  warehouse: { label: 'Warehouse', keywords: ['warehouse', 'fulfillment', 'material handler'] },
  hospitality: { label: 'Hospitality', keywords: ['hospitality', 'hotel', 'restaurant', 'barista', 'server'] },
  driver: { label: 'Driver', keywords: ['driver', 'delivery associate', 'courier'] },
  education: { label: 'Education', keywords: ['teacher', 'tutor', 'instructor', 'education'] },
  accountant: { label: 'Accountant', keywords: ['accountant', 'accounting', 'bookkeeper'] },
  writer: { label: 'Writer', keywords: ['writer', 'content strategist', 'copywriter'] },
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
  { slug: 'dallas', label: 'Dallas', match: ['Dallas'] },
  { slug: 'houston', label: 'Houston', match: ['Houston'] },
  { slug: 'atlanta', label: 'Atlanta', match: ['Atlanta'] },
  { slug: 'phoenix', label: 'Phoenix', match: ['Phoenix'] },
  { slug: 'san-diego', label: 'San Diego', match: ['San Diego'] },
  { slug: 'miami', label: 'Miami', match: ['Miami'] },
  { slug: 'washington-dc', label: 'Washington, DC', match: ['Washington'] },
  { slug: 'philadelphia', label: 'Philadelphia', match: ['Philadelphia'] },
  { slug: 'portland', label: 'Portland', match: ['Portland'] },
  { slug: 'minneapolis', label: 'Minneapolis', match: ['Minneapolis'] },
  { slug: 'charlotte', label: 'Charlotte', match: ['Charlotte'] },
  { slug: 'raleigh', label: 'Raleigh', match: ['Raleigh'] },
  { slug: 'nashville', label: 'Nashville', match: ['Nashville'] },
  { slug: 'salt-lake-city', label: 'Salt Lake City', match: ['Salt Lake City'] },
  { slug: 'las-vegas', label: 'Las Vegas', match: ['Las Vegas'] },
  { slug: 'detroit', label: 'Detroit', match: ['Detroit'] },
  { slug: 'columbus', label: 'Columbus', match: ['Columbus'] },
  { slug: 'pittsburgh', label: 'Pittsburgh', match: ['Pittsburgh'] },
  { slug: 'kansas-city', label: 'Kansas City', match: ['Kansas City'] },
  { slug: 'st-louis', label: 'St. Louis', match: ['St. Louis', 'Saint Louis'] },
  { slug: 'remote', label: 'Remote', match: [] },
];

/** All 50 states + DC, for state landing pages. `name` matches the full
 * state name the crawler stores in jobs.state. */
export const US_STATES: Array<{ slug: string; name: string; code: string }> = [
  ['alabama','Alabama','AL'],['alaska','Alaska','AK'],['arizona','Arizona','AZ'],
  ['arkansas','Arkansas','AR'],['california','California','CA'],['colorado','Colorado','CO'],
  ['connecticut','Connecticut','CT'],['delaware','Delaware','DE'],
  ['district-of-columbia','District of Columbia','DC'],['florida','Florida','FL'],
  ['georgia','Georgia','GA'],['hawaii','Hawaii','HI'],['idaho','Idaho','ID'],
  ['illinois','Illinois','IL'],['indiana','Indiana','IN'],['iowa','Iowa','IA'],
  ['kansas','Kansas','KS'],['kentucky','Kentucky','KY'],['louisiana','Louisiana','LA'],
  ['maine','Maine','ME'],['maryland','Maryland','MD'],['massachusetts','Massachusetts','MA'],
  ['michigan','Michigan','MI'],['minnesota','Minnesota','MN'],['mississippi','Mississippi','MS'],
  ['missouri','Missouri','MO'],['montana','Montana','MT'],['nebraska','Nebraska','NE'],
  ['nevada','Nevada','NV'],['new-hampshire','New Hampshire','NH'],['new-jersey','New Jersey','NJ'],
  ['new-mexico','New Mexico','NM'],['new-york','New York','NY'],['north-carolina','North Carolina','NC'],
  ['north-dakota','North Dakota','ND'],['ohio','Ohio','OH'],['oklahoma','Oklahoma','OK'],
  ['oregon','Oregon','OR'],['pennsylvania','Pennsylvania','PA'],['rhode-island','Rhode Island','RI'],
  ['south-carolina','South Carolina','SC'],['south-dakota','South Dakota','SD'],
  ['tennessee','Tennessee','TN'],['texas','Texas','TX'],['utah','Utah','UT'],
  ['vermont','Vermont','VT'],['virginia','Virginia','VA'],['washington','Washington','WA'],
  ['west-virginia','West Virginia','WV'],['wisconsin','Wisconsin','WI'],['wyoming','Wyoming','WY'],
].map(([slug, name, code]) => ({ slug, name, code }));

const JOB_COLUMNS = `
  id, slug, company, ats, title, apply_url,
  first_posted_at, first_posted_estimated, first_seen_at,
  location_raw, city, state, country, remote, is_bay_area, location_verified,
  department, team, workplace_type, employment_type, salary_text, description_html
`;

export async function listJobs(filters: ListFilters = {}): Promise<{ jobs: Job[]; total: number }> {
  const days = filters.days === 1 ? 1 : filters.days === 2 ? 2 : 7;
  const limit = Math.min(filters.limit ?? 100, 5000);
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
  if (filters.state) {
    const stateEntry = US_STATES.find((st) => st.slug === filters.state);
    if (stateEntry) {
      params.push(stateEntry.name);
      where.push(`state = $${params.length}`);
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

export async function getCounts(): Promise<{ d1: number; d2: number; d7: number }> {
  const [d1, d2, d7] = await Promise.all([
    query<{ count: string }>(
      `SELECT count(*)::text AS count FROM jobs WHERE first_posted_at >= now() - interval '1 days'`,
    ),
    query<{ count: string }>(
      `SELECT count(*)::text AS count FROM jobs WHERE first_posted_at >= now() - interval '2 days'`,
    ),
    query<{ count: string }>(
      `SELECT count(*)::text AS count FROM jobs WHERE first_posted_at >= now() - interval '7 days'`,
    ),
  ]);
  return {
    d1: Number(d1[0]?.count ?? 0),
    d2: Number(d2[0]?.count ?? 0),
    d7: Number(d7[0]?.count ?? 0),
  };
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

/** Live job counts per state, for state landing pages and the sitemap. */
export async function listStateCounts(): Promise<Map<string, number>> {
  const rows = await query<{ state: string; count: string }>(
    `SELECT state, count(*)::text AS count FROM jobs
     WHERE first_posted_at >= now() - interval '${WINDOW_DAYS} days'
       AND state IS NOT NULL GROUP BY state`,
  );
  return new Map(rows.map((r) => [r.state, Number(r.count)]));
}

/** More fresh jobs at the same company (excluding the current job). */
export async function getMoreAtCompany(job: Job, limit = 5): Promise<Job[]> {
  return query<Job>(
    `SELECT ${JOB_COLUMNS} FROM jobs
     WHERE company = $1 AND id <> $2
       AND first_posted_at >= now() - interval '${WINDOW_DAYS} days'
     ORDER BY first_posted_at DESC LIMIT $3::int`,
    [job.company, job.id, limit],
  );
}

/** Similar fresh jobs: same city or shared title keywords, other companies. */
export async function getSimilarJobs(job: Job, limit = 6): Promise<Job[]> {
  const stop = new Set(['senior', 'staff', 'lead', 'principal', 'manager', 'engineer', 'the', 'and', 'for', 'with']);
  const words = job.title
    .toLowerCase()
    .replace(/[^a-z ]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 3 && !stop.has(w))
    .slice(0, 3);
  const params: unknown[] = [job.id, job.company];
  const ors: string[] = [];
  if (job.city) {
    params.push(job.city);
    ors.push(`city = $${params.length}`);
  }
  for (const w of words) {
    params.push(`%${w}%`);
    ors.push(`lower(title) LIKE $${params.length}`);
  }
  if (ors.length === 0) return [];
  params.push(limit);
  return query<Job>(
    `SELECT ${JOB_COLUMNS} FROM jobs
     WHERE id <> $1 AND company <> $2
       AND first_posted_at >= now() - interval '${WINDOW_DAYS} days'
       AND (${ors.join(' OR ')})
     ORDER BY first_posted_at DESC LIMIT $${params.length}::int`,
    params,
  );
}
