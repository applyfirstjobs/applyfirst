/**
 * Oracle Recruiting Cloud (Fusion HCM Candidate Experience).
 *
 * Public, unauthenticated JSON endpoints behind every Oracle CE career site:
 *
 *   List:   GET https://{host}/hcmRestApi/resources/latest/recruitingCEJobRequisitions
 *             ?onlyData=true&expand=requisitionList.secondaryLocations
 *             &finder=findReqs;siteNumber={site},limit=200,offset={n},sortBy=POSTING_DATES_DESC
 *   Detail: GET https://{host}/hcmRestApi/resources/latest/recruitingCEJobRequisitionDetails
 *             ?expand=all&onlyData=true&finder=ById;Id={id},siteNumber={site}
 *   Sites:  GET https://{host}/hcmRestApi/resources/latest/recruitingCESites?onlyData=true
 *             (lists SiteNumber/SiteName pairs — how a tenant's sites are discovered)
 *
 * Board slug format: "{host}/{siteNumber}", e.g.
 * "efds.fa.em5.oraclecloud.com/CX_1" (Ford), "ebwh.fa.us2.oraclecloud.com/CX_1001"
 * (Macy's). The host is NOT derivable from the company name; it must be copied
 * from the employer's career-site URL. WARNING: a wrong siteNumber does not
 * error — some tenants return another site's jobs — so site numbers must be
 * verified via recruitingCESites before seeding.
 *
 * DATE SEMANTICS (verified live 2026-12-24 against Ford / Macy's / Adventist):
 * - List `PostedDate` is date-only ("2026-12-24") and equals the date part of
 *   the detail record's `ExternalPostedStartDate` timestamp
 *   ("2026-12-24T17:18:22+00:00") — i.e. when the current external posting
 *   started. There is no last-updated field in the public payload to confuse
 *   it with. Caveat: an employer who unposts/reposts (common for evergreen
 *   retail/healthcare reqs) resets the start date, so this is "current
 *   posting start", the same semantics as Greenhouse `first_published`.
 * - We fetch the detail record for in-window jobs anyway (for the
 *   description), and prefer its precise ExternalPostedStartDate timestamp.
 *   Jobs we don't detail-fetch keep PostedDate at midnight UTC.
 *
 * Apply URL: https://{host}/hcmUI/CandidateExperience/en/sites/{site}/job/{Id}
 *
 */

import { fetchJson } from './http.js';
import type { RawJob, Source } from '../types.js';

interface OracleListJob {
  Id: string;
  Title: string;
  PostedDate: string | null; // "2026-12-24", date-only
  PostingEndDate: string | null;
  PrimaryLocation: string | null; // "Chicago Heights, IL, United States"
  PrimaryLocationCountry: string | null; // "US"
  Department: string | null;
  Organization: string | null;
  JobType: string | null;
  WorkplaceType: string | null; // "On-site" | "Hybrid" | "Remote"
  ShortDescriptionStr: string | null;
  secondaryLocations?: Array<{ Name?: string | null }> | null;
}

interface OracleListResponse {
  items: Array<{
    TotalJobsCount: number;
    requisitionList?: OracleListJob[];
  }>;
}

interface OracleDetail {
  Id: string;
  ExternalPostedStartDate: string | null; // ISO timestamp
  ExternalDescriptionStr: string | null; // employer HTML
  ExternalQualificationsStr: string | null;
  ExternalResponsibilitiesStr: string | null;
}

const PAGE_SIZE = 200; // endpoint caps a page at 200 requisitions
/** Stop paging once a whole page is older than this — the site only lists
 * recent jobs, and mega-boards (Macy's 2,553) shouldn't cost 13 requests
 * when only the first pages can be in-window. Sorted POSTING_DATES_DESC. */
const PAGE_CUTOFF_DAYS = 10;

function parseBoardSlug(boardSlug: string): { host: string; site: string } {
  const [host, site] = boardSlug.split('/');
  if (!host || !site) {
    throw new Error(
      `Oracle boardSlug must be "{host}/{siteNumber}", got "${boardSlug}"`,
    );
  }
  return { host, site };
}

export async function fetchOracle(source: Source): Promise<RawJob[]> {
  const { host, site } = parseBoardSlug(source.boardSlug);
  const base = `https://${host}/hcmRestApi/resources/latest`;
  const cutoff = Date.now() - PAGE_CUTOFF_DAYS * 24 * 60 * 60 * 1000;

  const jobs: RawJob[] = [];
  for (let offset = 0; ; offset += PAGE_SIZE) {
    const finder =
      `findReqs;siteNumber=${site},limit=${PAGE_SIZE},offset=${offset},` +
      `sortBy=POSTING_DATES_DESC`;
    const data = await fetchJson<OracleListResponse>(
      `${base}/recruitingCEJobRequisitions?onlyData=true` +
        `&expand=requisitionList.secondaryLocations` +
        `&finder=${encodeURIComponent(finder)}`,
    );
    const item = data.items?.[0];
    const page = item?.requisitionList ?? [];
    if (page.length === 0) break;

    let pageAllOld = true;
    for (const j of page) {
      if (!j.PostedDate) continue; // no posted date -> cannot list, never guess
      const posted = new Date(`${j.PostedDate}T00:00:00Z`);
      if (posted.getTime() >= cutoff) pageAllOld = false;
      jobs.push({
        externalId: String(j.Id),
        title: j.Title,
        applyUrl:
          `https://${host}/hcmUI/CandidateExperience/en/sites/${site}` +
          `/job/${j.Id}`,
        firstPostedAt: posted,
        firstPostedEstimated: false,
        locationRaw: j.PrimaryLocation ?? '',
        department: j.Department ?? null,
        team: j.Organization ?? null,
        workplaceType: j.WorkplaceType ?? null,
        employmentType: j.JobType ?? null,
        descriptionHtml: null,
        salaryText: null, // not in the public payload; never inferred
      });
    }
    if (pageAllOld || offset + PAGE_SIZE >= (item?.TotalJobsCount ?? 0)) break;
  }

  // Descriptions + precise posted timestamp: detail-fetch ONLY in-window
  // jobs, bounded concurrency (same pattern as the Greenhouse fetcher).
  const detailCutoff = Date.now() - 8 * 24 * 60 * 60 * 1000;
  const recent = jobs.filter((j) => j.firstPostedAt.getTime() >= detailCutoff);
  let next = 0;
  async function worker() {
    while (next < recent.length) {
      const job = recent[next++];
      try {
        const finder = `ById;Id=${job.externalId},siteNumber=${site}`;
        const data = await fetchJson<{ items: OracleDetail[] }>(
          `${base}/recruitingCEJobRequisitionDetails?expand=all&onlyData=true` +
            `&finder=${encodeURIComponent(finder)}`,
        );
        const detail = data.items?.[0];
        if (detail) {
          job.descriptionHtml =
            detail.ExternalDescriptionStr ??
            detail.ExternalResponsibilitiesStr ??
            null;
          if (detail.ExternalPostedStartDate) {
            job.firstPostedAt = new Date(detail.ExternalPostedStartDate);
          }
        }
      } catch {
        // Description is nice-to-have; a missing one must not kill the job.
        job.descriptionHtml = null;
      }
    }
  }
  await Promise.all(Array.from({ length: Math.min(5, recent.length) }, worker));

  return jobs;
}
