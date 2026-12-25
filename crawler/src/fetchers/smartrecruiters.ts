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
}

interface SmartRecruitersDetail {
  postingUrl?: string;
  compensation?: {
    min?: number;
    max?: number;
    currency?: string;
    period?: string;
  } | null;
  jobAd?: {
    sections?: Record<string, { title?: string; text?: string }>;
  };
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
        descriptionHtml: null, // filled from detail endpoint below
        salaryText: null,
      });
    }
    offset += data.content.length;
    if (data.content.length === 0) break;
  }

  // The list API carries no description. Fetch the detail endpoint only for
  // jobs inside (or near) the listing window, bounded concurrency.
  // Detail also gives the real postingUrl and employer-listed compensation.
  const cutoff = Date.now() - 8 * 24 * 60 * 60 * 1000;
  const fresh = jobs.filter((j) => j.firstPostedAt.getTime() >= cutoff);
  let idx = 0;
  const workers = Array.from({ length: Math.min(6, fresh.length) }, async () => {
    while (idx < fresh.length) {
      const job = fresh[idx++];
      try {
        const detail = await fetchJson<SmartRecruitersDetail>(
          `https://api.smartrecruiters.com/v1/companies/${source.boardSlug}/postings/${job.externalId}`,
        );
        const sections = detail.jobAd?.sections ?? {};
        const html = Object.values(sections)
          .filter((sec) => sec?.text)
          .map((sec) => (sec.title ? `<h3>${sec.title}</h3>${sec.text}` : sec.text))
          .join('\n');
        if (html) job.descriptionHtml = html;
        if (detail.postingUrl) job.applyUrl = detail.postingUrl;
        const c = detail.compensation;
        if (c && (c.min || c.max) && c.currency === 'USD') {
          const fmt = (n: number) => `$${n.toLocaleString('en-US')}`;
          const range =
            c.min && c.max ? `${fmt(c.min)}–${fmt(c.max)}` : fmt((c.min ?? c.max) as number);
          job.salaryText = c.period === 'HOURLY' ? `${range}/hour` : `${range}/year`;
        }
      } catch {
        // Keep the job without description rather than dropping it.
      }
    }
  });
  await Promise.all(workers);

  return jobs;
}
