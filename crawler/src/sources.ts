/**
 * Seeded source list: company career boards across the 6 ATS platforms.
 *
 * Provenance: these 91 boards are the FreshPulse prototype's verified list,
 * last crawled successfully Nov 1–11, 2026 (every board returned jobs or a
 * valid empty feed, zero crawl errors on the Nov 11 run). They are marked
 * `verified: 'prototype'` — the first production crawl re-verifies each
 * board and the crawler disables any that 404 or stop returning a usable
 * feed. Do not add a board slug here you have not verified; add it with
 * `verified: 'unverified'` and let the first crawl prove it.
 *
 * Workday board slugs are "tenant/site" — the fetcher splits them.
 */

import type { AtsPlatform, Source } from './types.js';

type Entry = [company: string, ats: AtsPlatform, boardSlug: string, notes?: string];

const ENTRIES: Entry[] = [
  // ---- Greenhouse (33) ----
  ['Affirm', 'greenhouse', 'affirm'],
  ['Airbnb', 'greenhouse', 'airbnb'],
  ['Anthropic', 'greenhouse', 'anthropic'],
  ['Asana', 'greenhouse', 'asana'],
  ['Block', 'greenhouse', 'block'],
  ['Brex', 'greenhouse', 'brex'],
  ['Checkr', 'greenhouse', 'checkr'],
  ['Chime', 'greenhouse', 'chime'],
  ['Coinbase', 'greenhouse', 'coinbase'],
  ['Databricks', 'greenhouse', 'databricks'],
  ['Discord', 'greenhouse', 'discord'],
  ['Dropbox', 'greenhouse', 'dropbox'],
  ['Elastic', 'greenhouse', 'elastic'],
  ['Faire', 'greenhouse', 'faire'],
  ['Figma', 'greenhouse', 'figma'],
  ['Flexport', 'greenhouse', 'flexport'],
  ['Gusto', 'greenhouse', 'gusto'],
  ['Instacart', 'greenhouse', 'instacart'],
  ['Intercom', 'greenhouse', 'intercom'],
  ['Lyft', 'greenhouse', 'lyft'],
  ['Mercury', 'greenhouse', 'mercury'],
  ['MongoDB', 'greenhouse', 'mongodb'],
  ['Nuro', 'greenhouse', 'nuro'],
  ['Okta', 'greenhouse', 'okta'],
  ['Pinterest', 'greenhouse', 'pinterest'],
  ['Reddit', 'greenhouse', 'reddit'],
  ['Robinhood', 'greenhouse', 'robinhood'],
  ['Samsara', 'greenhouse', 'samsara'],
  ['Scale AI', 'greenhouse', 'scaleai'],
  ['SoFi', 'greenhouse', 'sofi'],
  ['Stripe', 'greenhouse', 'stripe'],
  ['Twilio', 'greenhouse', 'twilio'],
  ['Verkada', 'greenhouse', 'verkada'],

  // ---- Ashby (33) ----
  // NOTE (2026-11-11): the documented public Job Board API returned HTTP 401
  // from our probe environment. The prototype crawls these boards fine from
  // the Muse runtime. See fetchers/ashby.ts — verify on first production run.
  ['Airbyte', 'ashby', 'airbyte'],
  ['Amplitude', 'ashby', 'amplitude'],
  ['Anyscale', 'ashby', 'anyscale'],
  ['Baseten', 'ashby', 'baseten'],
  ['Benchling', 'ashby', 'benchling'],
  ['Clerk', 'ashby', 'clerk'],
  ['Cohere', 'ashby', 'cohere'],
  ['Cursor', 'ashby', 'cursor'],
  ['Decagon', 'ashby', 'decagon'],
  ['ElevenLabs', 'ashby', 'elevenlabs'],
  ['Fireworks AI', 'ashby', 'fireworks'],
  ['Gamma', 'ashby', 'gamma'],
  ['Harvey', 'ashby', 'harvey'],
  ['Hightouch', 'ashby', 'hightouch'],
  ['Inngest', 'ashby', 'inngest'],
  ['LangChain', 'ashby', 'langchain'],
  ['Linear', 'ashby', 'linear'],
  ['Mercor', 'ashby', 'mercor'],
  ['Mintlify', 'ashby', 'mintlify'],
  ['Modal', 'ashby', 'modal'],
  ['Notion', 'ashby', 'notion'],
  ['OpenAI', 'ashby', 'openai'],
  ['Perplexity', 'ashby', 'perplexity'],
  ['Plaid', 'ashby', 'plaid'],
  ['Ramp', 'ashby', 'ramp'],
  ['Replit', 'ashby', 'replit'],
  ['Sentry', 'ashby', 'sentry'],
  ['Sierra', 'ashby', 'sierra'],
  ['Supabase', 'ashby', 'supabase'],
  ['Temporal', 'ashby', 'temporal'],
  ['Vapi', 'ashby', 'vapi'],
  ['WorkOS', 'ashby', 'workos'],
  ['Writer', 'ashby', 'writer'],

  // ---- Lever (14) ----
  ['Aleph', 'lever', 'aleph'],
  ['Berkshire Hathaway Homestate', 'lever', 'bhhc'],
  ['BPM', 'lever', 'bpmcpa'],
  ['Coupa', 'lever', 'coupa'],
  ['Drivetrain', 'lever', 'drivetrain'],
  ['JumpCloud', 'lever', 'jumpcloud'],
  ['Loft Orbital', 'lever', 'loftorbital'],
  ['Palantir', 'lever', 'palantir'],
  ['Picus Security', 'lever', 'picus'],
  ['Pigment', 'lever', 'pigment'],
  ['Saviynt', 'lever', 'saviynt'],
  ['Sophos', 'lever', 'sophos'],
  ['Spotify', 'lever', 'spotify'],
  ['Swiftly', 'lever', 'goswift'],

  // ---- Workday (4) ----
  ['Adobe', 'workday', 'adobe.wd5/external_experienced'],
  ['Fenwick', 'workday', 'fenwick.wd1/Fenwick_External_Careers'],
  ['NVIDIA', 'workday', 'nvidia.wd5/NVIDIAExternalCareerSite'],
  ['Salesforce', 'workday', 'salesforce.wd12/External_Career_Site'],

  // ---- SmartRecruiters (5) ----
  ['Freshworks', 'smartrecruiters', 'freshworks'],
  ['LinkedIn', 'smartrecruiters', 'linkedin3'],
  ['ServiceNow', 'smartrecruiters', 'servicenow'],
  ['Ubisoft', 'smartrecruiters', 'Ubisoft2'],
  ['Unitek Learning', 'smartrecruiters', 'UnitekLearning'],

  // ---- Workable (2) ----
  ['Fortanix', 'workable', 'fortanix'],
  ['Hugging Face', 'workable', 'huggingface'],
];

function careersUrlFor(ats: AtsPlatform, boardSlug: string): string {
  switch (ats) {
    case 'greenhouse':
      return `https://job-boards.greenhouse.io/${boardSlug}`;
    case 'ashby':
      return `https://jobs.ashbyhq.com/${boardSlug}`;
    case 'lever':
      return `https://jobs.lever.co/${boardSlug}`;
    case 'smartrecruiters':
      return `https://careers.smartrecruiters.com/${boardSlug}`;
    case 'workable':
      return `https://apply.workable.com/${boardSlug}`;
    case 'workday': {
      const [tenant, ...rest] = boardSlug.split('/');
      return `https://${tenant}.myworkdayjobs.com/${rest.join('/')}`;
    }
  }
}

export const SOURCES: Source[] = ENTRIES.map(([company, ats, boardSlug, notes]) => ({
  id: `${ats}/${boardSlug}`,
  company,
  ats,
  boardSlug,
  careersUrl: careersUrlFor(ats, boardSlug),
  enabled: true,
  verified: 'prototype',
  notes,
}));

/**
 * Verified-broken board combinations. DO NOT re-add without a live check.
 * - DoorDash/Greenhouse: 404
 * - Scale AI/Ashby: 404 (Scale AI on Greenhouse works and is seeded above)
 * - Anthropic/Ashby: 404 (Anthropic on Greenhouse works and is seeded above)
 */
export const EXCLUDED_BOARDS: Array<{
  company: string;
  ats: AtsPlatform;
  boardSlug: string;
  reason: string;
}> = [
  { company: 'DoorDash', ats: 'greenhouse', boardSlug: 'doordash', reason: '404 — verified Nov 1, 2026' },
  { company: 'Scale AI', ats: 'ashby', boardSlug: 'scaleai', reason: '404 — verified Nov 1, 2026 (Greenhouse board works)' },
  { company: 'Anthropic', ats: 'ashby', boardSlug: 'anthropic', reason: '404 — verified Nov 1, 2026 (Greenhouse board works)' },
];
