/**
 * Workable widget API (public).
 *
 *   GET https://apply.workable.com/api/v1/widget/accounts/{slug}
 *
 * Returns the account plus a `jobs` array. Each job has `published_on`
 * (YYYY-MM-DD — the posted date), `url` (the individual job page),
 * `shortcode` (stable id), `locations` (city/state/country), `department`
 * and `employment_type`. With `?details=true` each job also carries
 * `description` (employer HTML).
 *
 * Verified live against Hugging Face's board, Nov 11, 2026.
 */

import { fetchJson } from './http.js';
import type { RawJob, Source } from '../types.js';

interface WorkableJob {
  title: string;
  shortcode: string;
  url: string;
  published_on: string | null;
  created_at: string | null;
  department: string;
  employment_type: string;
  description?: string;
  telecommuting: boolean;
  locations: Array<{
    city?: string;
    region?: string;
    country?: string;
    countryCode?: string;
  }>;
}

interface WorkableResponse {
  jobs: WorkableJob[];
}

export async function fetchWorkable(source: Source): Promise<RawJob[]> {
  const data = await fetchJson<WorkableResponse>(
    `https://apply.workable.com/api/v1/widget/accounts/${source.boardSlug}?details=true`,
  );

  return data.jobs
    .filter((j) => j.published_on)
    .map((j) => {
      const loc = j.locations?.[0];
      const locationRaw = loc
        ? [loc.city, loc.region, loc.country].filter(Boolean).join(', ')
        : '';
      return {
        externalId: j.shortcode,
        title: j.title,
        applyUrl: j.url,
        firstPostedAt: new Date(j.published_on as string),
        firstPostedEstimated: false,
        locationRaw,
        department: j.department || null,
        team: null,
        workplaceType: j.telecommuting ? 'Remote' : null,
        employmentType: j.employment_type || null,
        descriptionHtml: j.description || null,
        salaryText: null,
      };
    });
}
