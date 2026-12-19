/**
 * Ashby Job Board API (public).
 *
 *   GET https://api.ashbyhq.com/job-board-api/job-board/{slug}?includeCompensation=true
 *
 * Returns jobs with `publishedAt` (the posted date), `jobUrl` / `applyUrl`,
 * `compensationTierSummary` when includeCompensation is set, plus
 * `workplaceType`, `isRemote`, `employmentType`, `department`/`team` and
 * `descriptionHtml`.
 *
 * Salary rule: show `compensationTierSummary` ONLY when the employer allows
 * it (`shouldDisplayCompensationOnJobPostings` is not false). Ashby's own
 * flag is the employer's choice — respect it.
 *
 * ⚠ VERIFICATION STATUS (2026-11-11): this documented endpoint returned
 * HTTP 401 from our probe environment (curl and a browser fetch both).
 * The FreshPulse prototype crawls Ashby boards successfully from the Muse
 * runtime, so the endpoint itself is real — the 401 is likely egress-IP /
 * TLS-fingerprint filtering on Ashby's side, or an endpoint change. The
 * fetcher implements the documented endpoint as-is; the FIRST production
 * run must confirm Ashby works, and if it still 401s, switch to the
 * front-end's own data endpoint (what jobs.ashbyhq.com calls) or an Ashby
 * API key from the employer's Ashby dashboard. Do not silently drop Ashby
 * boards — a failing source must show up in the crawl summary.
 */

import { fetchJson } from './http.js';
import type { RawJob, Source } from '../types.js';

interface AshbyJob {
  id: string;
  title: string;
  publishedAt: string | null;
  jobUrl: string;
  applyUrl: string;
  location: string | null;
  department: string | null;
  team: string | null;
  workplaceType: string | null;
  isRemote: boolean;
  employmentType: string | null;
  descriptionHtml: string | null;
  compensationTierSummary: string | null;
  shouldDisplayCompensationOnJobPostings?: boolean;
}

export async function fetchAshby(source: Source): Promise<RawJob[]> {
  const data = await fetchJson<{ jobs: AshbyJob[] }>(
    `https://api.ashbyhq.com/job-board-api/job-board/${source.boardSlug}?includeCompensation=true`,
  );

  return data.jobs
    .filter((j) => j.publishedAt)
    .map((j) => ({
      externalId: j.id,
      title: j.title,
      applyUrl: j.applyUrl || j.jobUrl,
      firstPostedAt: new Date(j.publishedAt as string),
      firstPostedEstimated: false,
      locationRaw: j.location ?? '',
      department: j.department,
      team: j.team,
      workplaceType: j.workplaceType ?? (j.isRemote ? 'Remote' : null),
      employmentType: j.employmentType,
      descriptionHtml: j.descriptionHtml,
      // Employer-listed pay only, and only when the employer allows display.
      salaryText:
        j.shouldDisplayCompensationOnJobPostings === false
          ? null
          : j.compensationTierSummary,
    }));
}
