/**
 * Postgres layer for the ApplyFirst crawler.
 *
 * Schema:
 *   sources — one row per company board, seeded from sources.ts.
 *   jobs    — one row per job, unique on (source_id, external_id).
 *             first_seen_at is set once, on first insert, and never updated.
 *             last_seen_at is refreshed every crawl in which the job is
 *             still present in its board's feed.
 */

import pg from 'pg';
import { config } from './config.js';
import type { NormalizedJob, Source } from './types.js';

export const pool = new pg.Pool({
  connectionString: config.databaseUrl,
  max: 10,
});

export async function ensureSchema(): Promise<void> {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS sources (
      id TEXT PRIMARY KEY,
      company TEXT NOT NULL,
      ats TEXT NOT NULL,
      board_slug TEXT NOT NULL,
      careers_url TEXT NOT NULL,
      enabled BOOLEAN NOT NULL DEFAULT true,
      verified TEXT NOT NULL DEFAULT 'unverified',
      notes TEXT,
      last_crawled_at TIMESTAMPTZ,
      last_error TEXT,
      last_job_count INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS jobs (
      id SERIAL PRIMARY KEY,
      slug TEXT NOT NULL UNIQUE,
      source_id TEXT NOT NULL REFERENCES sources(id),
      company TEXT NOT NULL,
      ats TEXT NOT NULL,
      external_id TEXT NOT NULL,
      title TEXT NOT NULL,
      apply_url TEXT NOT NULL,
      first_posted_at TIMESTAMPTZ NOT NULL,
      first_posted_estimated BOOLEAN NOT NULL DEFAULT false,
      first_seen_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      last_seen_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      last_verified_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      location_raw TEXT NOT NULL DEFAULT '',
      city TEXT,
      state TEXT,
      country TEXT,
      remote BOOLEAN NOT NULL DEFAULT false,
      is_bay_area BOOLEAN NOT NULL DEFAULT false,
      location_verified BOOLEAN NOT NULL DEFAULT true,
      department TEXT,
      team TEXT,
      workplace_type TEXT,
      employment_type TEXT,
      salary_text TEXT,
      description_html TEXT,
      UNIQUE (source_id, external_id)
    );

    CREATE INDEX IF NOT EXISTS jobs_first_posted_idx ON jobs (first_posted_at DESC);
    CREATE INDEX IF NOT EXISTS jobs_company_idx ON jobs (company);
    CREATE INDEX IF NOT EXISTS jobs_city_idx ON jobs (city);
    CREATE INDEX IF NOT EXISTS jobs_bay_area_idx ON jobs (is_bay_area);
  `);
}

export async function upsertSources(sources: Source[]): Promise<void> {
  for (const s of sources) {
    await pool.query(
      `INSERT INTO sources (id, company, ats, board_slug, careers_url, enabled, verified, notes)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       ON CONFLICT (id) DO UPDATE SET
         company = EXCLUDED.company,
         ats = EXCLUDED.ats,
         board_slug = EXCLUDED.board_slug,
         careers_url = EXCLUDED.careers_url,
         enabled = EXCLUDED.enabled,
         verified = EXCLUDED.verified,
         notes = EXCLUDED.notes`,
      [s.id, s.company, s.ats, s.boardSlug, s.careersUrl, s.enabled, s.verified, s.notes ?? null],
    );
  }
}

export async function upsertJob(job: NormalizedJob): Promise<'inserted' | 'updated'> {
  const res = await pool.query(
    `INSERT INTO jobs (
       slug, source_id, company, ats, external_id, title, apply_url,
       first_posted_at, first_posted_estimated,
       location_raw, city, state, country, remote, is_bay_area, location_verified,
       department, team, workplace_type, employment_type, salary_text, description_html
     ) VALUES (
       $1, $2, $3, $4, $5, $6, $7,
       $8, $9,
       $10, $11, $12, $13, $14, $15, $16,
       $17, $18, $19, $20, $21, $22
     )
     ON CONFLICT (source_id, external_id) DO UPDATE SET
       title = EXCLUDED.title,
       apply_url = EXCLUDED.apply_url,
       first_posted_at = EXCLUDED.first_posted_at,
       first_posted_estimated = EXCLUDED.first_posted_estimated,
       last_seen_at = now(),
       last_verified_at = now(),
       location_raw = EXCLUDED.location_raw,
       city = EXCLUDED.city,
       state = EXCLUDED.state,
       country = EXCLUDED.country,
       remote = EXCLUDED.remote,
       is_bay_area = EXCLUDED.is_bay_area,
       location_verified = EXCLUDED.location_verified,
       department = EXCLUDED.department,
       team = EXCLUDED.team,
       workplace_type = EXCLUDED.workplace_type,
       employment_type = EXCLUDED.employment_type,
       salary_text = EXCLUDED.salary_text,
       description_html = EXCLUDED.description_html
     RETURNING (xmax = 0) AS inserted`,
    [
      job.slug, job.sourceId, job.company, job.ats, job.externalId, job.title,
      job.applyUrl, job.firstPostedAt, job.firstPostedEstimated,
      job.locationRaw, job.city, job.state, job.country, job.remote,
      job.isBayArea, job.locationVerified,
      job.department ?? null, job.team ?? null, job.workplaceType ?? null,
      job.employmentType ?? null, job.salaryText ?? null,
      job.descriptionHtml ?? null,
    ],
  );
  return res.rows[0]?.inserted ? 'inserted' : 'updated';
}

/** Remove a job that is now definitively out of scope (e.g. non-US
 *  location after a filter fix), instead of letting it linger until the
 *  window purge catches it up to 2 days later. */
export async function deleteJob(sourceId: string, externalId: string): Promise<void> {
  await pool.query(
    `DELETE FROM jobs WHERE source_id = $1 AND external_id = $2`,
    [sourceId, externalId],
  );
}

export async function markSourceCrawled(
  sourceId: string,
  jobCount: number,
  error: string | null,
): Promise<void> {
  await pool.query(
    `UPDATE sources SET last_crawled_at = now(), last_job_count = $2, last_error = $3 WHERE id = $1`,
    [sourceId, jobCount, error],
  );
}

/**
 * Purge rules, run after every crawl:
 *  1. Anything first-posted before the window cutoff is gone, whatever its
 *     state — the 2-day promise is absolute.
 *  2. Anything not seen in any successful source crawl for longer than the
 *     window (job removed from the board, or Apply link died) is gone.
 *     We only apply rule 2 for sources whose latest crawl succeeded, so a
 *     single failed crawl can never wipe a board's jobs.
 */
export async function purgeStale(windowDays: number): Promise<number> {
  const cutoff = new Date(Date.now() - windowDays * 24 * 60 * 60 * 1000);
  const res = await pool.query(
    `DELETE FROM jobs
      WHERE first_posted_at < $1
         OR (
           last_seen_at < $1
           AND source_id IN (
             SELECT id FROM sources WHERE last_error IS NULL
           )
         )`,
    [cutoff],
  );
  return res.rowCount ?? 0;
}

/** URL-safe slug for a job: company-title-externalId, unique per source. */
export function jobSlug(company: string, title: string, externalId: string): string {
  const slugify = (s: string) =>
    s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60);
  return `${slugify(company)}-${slugify(title)}-${slugify(externalId)}`.slice(0, 180);
}
