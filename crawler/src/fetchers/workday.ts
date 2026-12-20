/**
 * Workday Candidate Experience API.
 *
 *   POST https://{tenant}.wd5.myworkdayjobs.com/wday/cxs/{tenant}/{site}/jobs
 *   body: {"appliedFacets":{},"limit":20,"offset":0,"searchText":""}
 *
 * The board slug is "tenant/site" (e.g. "nvidia.wd5/NVIDIAExternalCareerSite").
 * Paginates with offset until `total` is reached.
 *
 * Two honesty caveats, both stored on the job:
 *  1. `postedOn` is a RELATIVE string ("Posted Today", "Posted Yesterday",
 *     "Posted 3 Days Ago", "Posted 30+ Days Ago"). It is parsed against the
 *     crawl date, so the date is an ESTIMATE (firstPostedEstimated = true)
 *     and the site shows it as "First seen", never as a verified posted date.
 *  2. `locationsText` is often "N Locations" for multi-location jobs. Those
 *     jobs are kept in US scope with locationVerified = false (the Apply
 *     link is still verified live) and dropped in Bay Area scope, where the
 *     location cannot be confirmed.
 *
 * Verified live against NVIDIA's board, Nov 11, 2026.
 */

import { fetchJson } from './http.js';
import type { RawJob, Source } from '../types.js';

interface WorkdayPosting {
  title: string;
  externalPath: string;
  locationsText: string;
  postedOn: string;
  bulletFields: string[];
}

interface WorkdayResponse {
  total: number;
  jobPostings: WorkdayPosting[];
}

interface WorkdayDetail {
  jobPostingInfo?: { jobDescription?: string };
}

/** Parse "Posted Today" / "Posted Yesterday" / "Posted N Days Ago". */
export function parseWorkdayPostedOn(postedOn: string, now: Date): Date | null {
  const s = postedOn.trim().toLowerCase();
  const day = 24 * 60 * 60 * 1000;
  if (s === 'posted today' || s === 'posted just now') return new Date(now);
  if (s === 'posted yesterday') return new Date(now.getTime() - day);
  const m = s.match(/posted (\d+)\+? days? ago/);
  if (m) return new Date(now.getTime() - Number(m[1]) * day);
  const w = s.match(/posted (\d+)\+? weeks? ago/);
  if (w) return new Date(now.getTime() - Number(w[1]) * 7 * day);
  const mo = s.match(/posted (\d+)\+? months? ago/);
  if (mo) return new Date(now.getTime() - Number(mo[1]) * 30 * day);
  return null;
}

function reqIdFromPath(externalPath: string): string {
  const m = externalPath.match(/_(JR\d+)\s*$/);
  return m ? m[1] : externalPath;
}

export async function fetchWorkday(source: Source): Promise<RawJob[]> {
  const [tenant, ...siteParts] = source.boardSlug.split('/');
  const site = siteParts.join('/');
  const base = `https://${tenant}.myworkdayjobs.com`;
  // NOTE: the host uses the full tenant ("nvidia.wd5") but the /wday/cxs/
  // path uses the bare tenant ("nvidia"). Using the full tenant here
  // returns HTTP 422.
  const cxsTenant = tenant.split('.')[0];
  const apiUrl = `${base}/wday/cxs/${cxsTenant}/${site}/jobs`;
  const now = new Date();
  const jobs: RawJob[] = [];

  const limit = 20;
  let offset = 0;
  let total = Infinity;

  while (offset < total) {
    const data = await fetchJson<WorkdayResponse>(apiUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ appliedFacets: {}, limit, offset, searchText: '' }),
    });
    total = data.total;
    for (const p of data.jobPostings) {
      const posted = parseWorkdayPostedOn(p.postedOn, now);
      if (!posted) continue;
      jobs.push({
        externalId: reqIdFromPath(p.externalPath),
        title: p.title,
        applyUrl: `${base}/${site}${p.externalPath}`,
        firstPostedAt: posted,
        firstPostedEstimated: true,
        locationRaw: p.locationsText ?? '',
        department: null,
        team: null,
        workplaceType: null,
        employmentType: null,
        descriptionHtml: null,
        salaryText: null,
        _externalPath: p.externalPath,
      } as RawJob & { _externalPath: string });
    }
    offset += data.jobPostings.length;
    if (data.jobPostings.length === 0) break;
  }

  // Descriptions for jobs inside (or near) the listing window only:
  // GET {base}/wday/cxs/{tenant}/{site}{externalPath}
  //   -> jobPostingInfo.jobDescription (employer HTML).
  const cutoff = Date.now() - 4 * 24 * 60 * 60 * 1000;
  const recent = jobs.filter((j) => j.firstPostedAt.getTime() >= cutoff);
  let next = 0;
  async function worker() {
    while (next < recent.length) {
      const job = recent[next++] as RawJob & { _externalPath: string };
      try {
        const detail = await fetchJson<WorkdayDetail>(
          `${base}/wday/cxs/${cxsTenant}/${site}${job._externalPath}`,
        );
        job.descriptionHtml = detail.jobPostingInfo?.jobDescription ?? null;
      } catch {
        job.descriptionHtml = null;
      }
    }
  }
  await Promise.all(Array.from({ length: Math.min(5, recent.length) }, worker));
  for (const job of jobs) {
    delete (job as RawJob & { _externalPath?: string })._externalPath;
  }

  return jobs;
}
