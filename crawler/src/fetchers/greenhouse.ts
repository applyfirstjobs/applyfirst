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
    if (!/salary|compensation|pay/i.test(m.name) || !m.value) continue;
    // Only accept values that actually look like money. Metadata fields
    // named like "pay" sometimes carry junk ("7.5", "Salary").
    const v = String(m.value).trim();
    if (/\$/.test(v) || /\d{2,3},\d{3}/.test(v) || /\d+(\.\d+)?\s*k\b/i.test(v)) {
      return v;
    }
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

  // Descriptions: fetch detail ONLY for jobs inside (or near) the listing
  // window. Boards can carry hundreds of old jobs; fetching every detail
  // in parallel gets rate-limited and the descriptions we actually need
  // come back empty. Bounded concurrency for the same reason.
  const cutoff = Date.now() - 4 * 24 * 60 * 60 * 1000;
  const recent = jobs.filter((j) => j.firstPostedAt.getTime() >= cutoff);
  let next = 0;
  async function worker() {
    while (next < recent.length) {
      const job = recent[next++];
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
    }
  }
  await Promise.all(Array.from({ length: Math.min(5, recent.length) }, worker));
  for (const job of jobs) {
    delete (job as RawJob & { _detailId?: number })._detailId;
  }

  return jobs;
}
