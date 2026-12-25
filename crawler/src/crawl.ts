/**
 * Crawl orchestration.
 *
 * One run:
 *   1. Fetch every enabled source board (bounded concurrency).
 *   2. Drop jobs with no usable posted date, jobs older than the window,
 *      and jobs outside the configured LOCATION_SCOPE.
 *   3. Verify every remaining job's Apply URL live; drop failures.
 *   4. Upsert the survivors (first_seen_at is set once, on insert).
 *   5. Purge anything older than the window or no longer seen.
 *
 * A source that errors never wipes its jobs: purge rule 2 (not-seen) only
 * applies to sources whose latest crawl succeeded.
 */

import { config } from './config.js';
import { deleteJob, jobSlug, markSourceCrawled, purgeStale, upsertJob } from './db.js';
import { fetchAshby } from './fetchers/ashby.js';
import { fetchGreenhouse } from './fetchers/greenhouse.js';
import { fetchLever } from './fetchers/lever.js';
import { fetchSmartRecruiters } from './fetchers/smartrecruiters.js';
import { fetchWorkable } from './fetchers/workable.js';
import { fetchWorkday } from './fetchers/workday.js';
import { fetchOracle } from './fetchers/oracle.js';
import { matchesScope, parseLocation } from './location.js';
import { verifyApplyUrl } from './verify.js';
import { SOURCES } from './sources.js';
import type {
  CrawlSummary,
  NormalizedJob,
  RawJob,
  Source,
  SourceCrawlResult,
} from './types.js';

const FETCHERS = {
  greenhouse: fetchGreenhouse,
  ashby: fetchAshby,
  lever: fetchLever,
  workday: fetchWorkday,
  smartrecruiters: fetchSmartRecruiters,
  workable: fetchWorkable,
  oracle: fetchOracle,
} as const;

function normalize(source: Source, raw: RawJob): NormalizedJob | null {
  const parsed = parseLocation(raw.locationRaw);
  if (!matchesScope(parsed, config.locationScope)) return null;

  return {
    ...raw,
    sourceId: source.id,
    company: source.company,
    ats: source.ats,
    slug: jobSlug(source.company, raw.title, raw.externalId),
    city: parsed.city,
    state: parsed.stateCode,
    country: parsed.country,
    remote: parsed.remote,
    isBayArea: parsed.isBayArea,
    // In US scope an unparseable location is kept but flagged; in Bay Area
    // scope matchesScope already dropped it, so this is always true there.
    locationVerified: !parsed.unverified,
  };
}

async function crawlSource(source: Source, cutoff: Date): Promise<SourceCrawlResult> {
  const result: SourceCrawlResult = {
    source,
    fetched: 0,
    kept: 0,
    skippedOld: 0,
    skippedLocation: 0,
    skippedNoDate: 0,
    failedVerify: 0,
  };

  let rawJobs: RawJob[];
  try {
    rawJobs = await FETCHERS[source.ats](source);
  } catch (err) {
    result.error = err instanceof Error ? err.message : String(err);
    await markSourceCrawled(source.id, 0, result.error);
    return result;
  }

  result.fetched = rawJobs.length;

  for (const raw of rawJobs) {
    if (!raw.firstPostedAt || Number.isNaN(raw.firstPostedAt.getTime())) {
      result.skippedNoDate += 1;
      continue;
    }
    if (raw.firstPostedAt < cutoff) {
      result.skippedOld += 1;
      continue;
    }
    const job = normalize(source, raw);
    if (!job) {
      result.skippedLocation += 1;
      // Out of scope now (e.g. non-US): drop any row stored before the
      // filter caught it, rather than waiting for the window purge.
      await deleteJob(source.id, raw.externalId);
      continue;
    }

    // Verify the Apply URL live before the job may be listed.
    const hints = [raw.externalId];
    const verified = await verifyApplyUrl(raw.applyUrl, hints);
    if (!verified.ok) {
      result.failedVerify += 1;
      continue;
    }
    if (verified.finalUrl) job.applyUrl = verified.finalUrl;

    await upsertJob(job);
    result.kept += 1;
  }

  await markSourceCrawled(source.id, result.kept, null);
  return result;
}

/** Run a bounded-concurrency map over the sources. */
async function mapConcurrent<T, R>(
  items: T[],
  concurrency: number,
  fn: (item: T) => Promise<R>,
): Promise<R[]> {
  const results: R[] = new Array(items.length);
  let next = 0;
  const workers = Array.from({ length: Math.min(concurrency, items.length) }, async () => {
    while (next < items.length) {
      const i = next;
      next += 1;
      results[i] = await fn(items[i] as T);
    }
  });
  await Promise.all(workers);
  return results;
}

export async function runCrawl(): Promise<CrawlSummary> {
  const startedAt = new Date();
  const cutoff = new Date(Date.now() - config.windowDays * 24 * 60 * 60 * 1000);
  const enabled = SOURCES.filter((s) => s.enabled);

  const perSource = await mapConcurrent(
    enabled,
    config.crawlConcurrency,
    (source) => crawlSource(source, cutoff),
  );

  const purged = await purgeStale(config.windowDays);
  const finishedAt = new Date();

  return {
    startedAt: startedAt.toISOString(),
    finishedAt: finishedAt.toISOString(),
    sourcesTotal: enabled.length,
    sourcesOk: perSource.filter((r) => !r.error).length,
    sourcesFailed: perSource.filter((r) => r.error).length,
    jobsFetched: perSource.reduce((n, r) => n + r.fetched, 0),
    jobsStored: perSource.reduce((n, r) => n + r.kept, 0),
    jobsPurged: purged,
    perSource,
  };
}
