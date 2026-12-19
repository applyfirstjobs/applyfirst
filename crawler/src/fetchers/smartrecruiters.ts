/**
 * SmartRecruiters public Postings API.
 *
 *   GET https://api.smartrecruiters.com/v1/companies/{slug}/postings?limit=100&offset=0
 *
 * `releasedDate` is the posted date (ISO timestamp). Location comes with a
 * `country` code ("us") and `fullLocation` string.
 *
 * The list API returns no direct apply URL, so the fetcher builds the
 * canonical job URL — https://jobs.smartrecruiters.com/{Company}/{id}-{slug}
 * — and the verification step confirms it resolves to the real job page.
 * A job whose constructed URL fails verification is dropped, never listed.
 *
 * Verified live against ServiceNow's board, Nov 11, 2026.
 */

import { fetchJson } from './http.js';
import type { RawJob, Source } from '../types.js';

interface SmartRecruitersPosting {
  id: string;
  name: string;
  releasedDate: string | null;
  company: { identifier: string; name: string };
  location: {
    city?: string;
    region?: string;
    country?: string;
    fullLocation?: string;
    remote?: boolean;
  } | null;
  department?: { label?: string };
  function?: { label?: string };
  typeOfEmployment?: { label?: string };
  jobAd?: { sections?: Array<{ text?: string }> };
}

interface SmartRecruitersResponse {
  totalFound: number;
  content: SmartRecruitersPosting[];
}

function slugify(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}

export async function fetchSmartRecruiters(source: Source): Promise<RawJob[]> {
  const jobs: RawJob[] = [];
  const limit = 100;
  let offset = 0;
  let total = Infinity;

  while (offset < total) {
    const data = await fetchJson<SmartRecruitersResponse>(
      `https://api.smartrecruiters.com/v1/companies/${source.boardSlug}/postings?limit=${limit}&offset=${offset}`,
    );
    total = data.totalFound;
    for (const p of data.content) {
      if (!p.releasedDate) continue;
      const companyName = p.company?.name ?? source.company;
      const description = p.jobAd?.sections
        ?.map((s) => s.text ?? '')
        .filter(Boolean)
        .join('\n');
      jobs.push({
        externalId: p.id,
        title: p.name,
        applyUrl: `https://jobs.smartrecruiters.com/${companyName}/${p.id}-${slugify(p.name)}`,
        firstPostedAt: new Date(p.releasedDate),
        firstPostedEstimated: false,
        locationRaw: p.location?.fullLocation ?? '',
        department: p.department?.label ?? null,
        team: p.function?.label ?? null,
        workplaceType: p.location?.remote ? 'Remote' : null,
        employmentType: p.typeOfEmployment?.label ?? null,
        descriptionHtml: description ? description : null,
        salaryText: null,
      });
    }
    offset += data.content.length;
    if (data.content.length === 0) break;
  }

  return jobs;
}
