/**
 * Greenhouse Job Board API.
 *
 *   GET https://boards-api.greenhouse.io/v1/boards/{slug}/jobs
 *
 * THE rule for Greenhouse: use `first_published`, NEVER `updated_at`.
 * `updated_at` changes whenever a job is edited, which resurrects months-old
 * jobs as "fresh" — the exact fakery ApplyFirst exists to avoid. A job with
 * no `first_published` is skipped, not dated from `updated_at`.
 *
 * The list response has no description, so for jobs inside the window we
 * fetch the detail endpoint once per job:
 *   GET https://boards-api.greenhouse.io/v1/boards/{slug}/jobs/{id}
 * which returns `content` (employer HTML description).
 *
 * Verified live against Figma's board, Nov 11, 2026.
 */

import { fetchJson } from './http.js';
import type { RawJob, Source } from '../types.js';

interface GreenhouseJob {
  id: number;
  internal_job_id: number;
  title: string;
  absolute_url: string;
  first_published: string | null;
  updated_at: string | null;
  location: { name: string } | null;
  metadata: Array<{ id: number; name: string; value: string | null }> | null;
}

interface GreenhouseDetail {
  content: string | null;
  first_published: string | null;
  absolute_url: string;
  location: { name: string } | null;
  metadata: GreenhouseJob['metadata'];
}

function salaryFromMetadata(
  metadata: GreenhouseJob['metadata'],
): string | null {
  if (!metadata) return null;
  for (const m of metadata) {
    if (/salary|compensation|pay/i.test(m.name) && m.value) return m.value;
  }
  return null;
}

export async function fetchGreenhouse(source: Source): Promise<RawJob[]> {
  const data = await fetchJson<{ jobs: GreenhouseJob[] }>(
    `https://boards-api.greenhouse.io/v1/boards/${source.boardSlug}/jobs`,
  );

  const jobs: RawJob[] = [];
  for (const j of data.jobs) {
    // first_published is the ONLY acceptable date. No fallback to updated_at.
    if (!j.first_published) continue;
    jobs.push({
      externalId: String(j.id),
      title: j.title,
      applyUrl: j.absolute_url,
      firstPostedAt: new Date(j.first_published),
      firstPostedEstimated: false,
      locationRaw: j.location?.name ?? '',
      department: null,
      team: null,
      workplaceType: null,
      employmentType: null,
      descriptionHtml: null,
      salaryText: salaryFromMetadata(j.metadata),
      _detailId: j.id,
    } as RawJob & { _detailId: number });
  }

  // Descriptions: fetch detail only for jobs we may actually list.
  // (The caller filters by window before/after; here we fetch for all
  // returned jobs and let the crawler drop old ones — detail fetches are
  // cheap and keep the code simple. Concurrency is bounded by the caller.)
  await Promise.all(
    jobs.map(async (job) => {
      const detailId = (job as RawJob & { _detailId: number })._detailId;
      try {
        const detail = await fetchJson<GreenhouseDetail>(
          `https://boards-api.greenhouse.io/v1/boards/${source.boardSlug}/jobs/${detailId}`,
        );
        job.descriptionHtml = detail.content;
      } catch {
        // Description is nice-to-have; a missing one must not kill the job.
        job.descriptionHtml = null;
      }
      delete (job as RawJob & { _detailId?: number })._detailId;
    }),
  );

  return jobs;
}
