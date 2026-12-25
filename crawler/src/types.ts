/**
 * Shared types for the ApplyFirst crawler.
 *
 * Core distinction, read this first:
 * - `firstPostedAt` = the date the employer first published the job, taken
 *   from the employer's own ATS data. This is the ONLY date the site may
 *   ever call a "posted date".
 * - `firstPostedEstimated` = true when the date is not a real timestamp but
 *   was derived from a relative string (Workday "Posted Today" / "Posted
 *   3 Days Ago"). Estimated dates are stored, displayed as "First seen",
 *   and NEVER fed to Google as datePosted.
 * - `firstSeenAt` = when our crawler first observed the job. It is a
 *   fallback label, never a posted date.
 */

export type AtsPlatform =
  | 'greenhouse'
  | 'ashby'
  | 'lever'
  | 'workday'
  | 'smartrecruiters'
  | 'workable'
  | 'oracle';

/** How confident we are that a seeded board slug is real. */
export type SourceVerification = 'prototype' | 'unverified';

export interface Source {
  /** Stable id, e.g. "greenhouse/figma". */
  id: string;
  company: string;
  ats: AtsPlatform;
  /** Board slug on the platform, e.g. "figma" or "nvidia.wd5/NVIDIAExternalCareerSite". */
  boardSlug: string;
  careersUrl: string;
  enabled: boolean;
  verified: SourceVerification;
  notes?: string;
}

/** A job exactly as one platform fetcher returns it, before DB storage. */
export interface RawJob {
  /** Platform-side id (Greenhouse numeric id, Ashby id, Lever id, Workday req id, …). */
  externalId: string;
  title: string;
  /** Direct link to the individual job page on the employer's own career site. */
  applyUrl: string;
  firstPostedAt: Date;
  firstPostedEstimated: boolean;
  locationRaw: string;
  department?: string | null;
  team?: string | null;
  workplaceType?: string | null;
  employmentType?: string | null;
  /** Employer-written HTML description, as returned by the platform. */
  descriptionHtml?: string | null;
  /** Salary text ONLY when the employer publishes it. Never inferred. */
  salaryText?: string | null;
}

export interface ParsedLocation {
  city: string | null;
  state: string | null;
  stateCode: string | null;
  country: string | null;
  remote: boolean;
  /** True when the location string proves a US location. */
  isUs: boolean;
  /** True when the location string proves a non-US location. */
  isNonUs: boolean;
  isBayArea: boolean;
  /** True when we could not parse the location at all. */
  unverified: boolean;
}

export interface NormalizedJob extends RawJob {
  sourceId: string;
  company: string;
  ats: AtsPlatform;
  slug: string;
  city: string | null;
  state: string | null;
  country: string | null;
  remote: boolean;
  isBayArea: boolean;
  locationVerified: boolean;
}

export interface SourceCrawlResult {
  source: Source;
  fetched: number;
  kept: number;
  skippedOld: number;
  skippedLocation: number;
  skippedNoDate: number;
  failedVerify: number;
  error?: string;
}

export interface CrawlSummary {
  startedAt: string;
  finishedAt: string;
  sourcesTotal: number;
  sourcesOk: number;
  sourcesFailed: number;
  jobsFetched: number;
  jobsStored: number;
  jobsPurged: number;
  perSource: SourceCrawlResult[];
}
