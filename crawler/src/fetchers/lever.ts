/**
 * Lever Postings API (public).
 *
 *   GET https://api.lever.co/v0/postings/{site}?mode=json
 *
 * `createdAt` is an epoch-millisecond string and is the posting's creation
 * date — that is the posted date. `hostedUrl` is the individual job page;
 * `applyUrl` is the same page with /apply. `categories` carries location /
 * team / commitment; `workplaceType` carries remote/hybrid/onsite.
 *
 * Verified live against Palantir's board, Nov 11, 2026.
 */

import { fetchJson } from './http.js';
import type { RawJob, Source } from '../types.js';

interface LeverPosting {
  id: string;
  text: string;
  hostedUrl: string;
  applyUrl: string;
  createdAt: string | number | null;
  categories?: {
    location?: string;
    team?: string;
    commitment?: string;
    allLocations?: string[];
  };
  country?: string;
  workplaceType?: string;
  descriptionBody?: string;
}

export async function fetchLever(source: Source): Promise<RawJob[]> {
  const postings = await fetchJson<LeverPosting[]>(
    `https://api.lever.co/v0/postings/${source.boardSlug}?mode=json`,
  );

  return postings
    .filter((p) => p.createdAt)
    .map((p) => {
      const locations = p.categories?.allLocations?.length
        ? p.categories.allLocations.join(' | ')
        : p.categories?.location ?? '';
      return {
        externalId: p.id,
        title: p.text,
        applyUrl: p.hostedUrl,
        firstPostedAt: new Date(Number(p.createdAt)),
        firstPostedEstimated: false,
        locationRaw: locations,
        department: null,
        team: p.categories?.team ?? null,
        workplaceType: p.workplaceType ?? null,
        employmentType: p.categories?.commitment ?? null,
        descriptionHtml: p.descriptionBody ?? null,
        salaryText: null,
      };
    });
}
