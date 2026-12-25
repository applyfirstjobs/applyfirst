/**
 * Seeded source list: company career boards across the 6 ATS platforms.
 *
 * Provenance: the original 91 boards are the FreshPulse prototype's verified list;
 * 87 more were probed and verified live on 2026-12-24 (178 total),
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
  // ---- Expansion 2026-12-24 (87 boards, each probed live: HTTP 200,
  // jobs returned, posted-date field present, US locations seen).
  // Geographic + industry spread beyond the original tech-heavy list. ----
  ['SpaceX', 'greenhouse', 'spacex'],
  ['Carvana', 'greenhouse', 'carvana'],
  ['Lucid Motors', 'greenhouse', 'lucidmotors'],
  ['Rocket Lab', 'greenhouse', 'rocketlab'],
  ['Hearst', 'greenhouse', 'hearst'],
  ['DoorDash', 'greenhouse', 'doordashusa'],
  ['Datadog', 'greenhouse', 'datadog'],
  ['HelloFresh', 'greenhouse', 'hellofresh'],
  ['Zscaler', 'greenhouse', 'zscaler'],
  ['Toast', 'greenhouse', 'toast'],
  ['One Medical', 'greenhouse', 'onemedical'],
  ['Roblox', 'greenhouse', 'roblox'],
  ['GitLab', 'greenhouse', 'gitlab'],
  ['Braze', 'greenhouse', 'braze'],
  ['Rubrik', 'greenhouse', 'rubrik'],
  ['Navan', 'greenhouse', 'tripactions'],
  ['Qualtrics', 'greenhouse', 'qualtrics'],
  ['Vast', 'greenhouse', 'vast'],
  ['Adyen', 'greenhouse', 'adyen'],
  ['Fivetran', 'greenhouse', 'fivetran'],
  ['Oscar Health', 'greenhouse', 'oscar'],
  ['Appian', 'greenhouse', 'appian'],
  ['Celonis', 'greenhouse', 'celonis'],
  ['Anaplan', 'greenhouse', 'anaplan'],
  ['OneTrust', 'greenhouse', 'onetrust'],
  ['Klaviyo', 'greenhouse', 'klaviyo'],
  ['Epic Games', 'greenhouse', 'epicgames'],
  ['Tailscale', 'greenhouse', 'tailscale'],
  ['Justworks', 'greenhouse', 'justworks'],
  ['Vercel', 'greenhouse', 'vercel'],
  ['Redwood Materials', 'greenhouse', 'redwoodmaterials'],
  ['Smartsheet', 'greenhouse', 'smartsheet'],
  ['Vultr', 'ashby', 'vultr'],
  ['Tanium', 'greenhouse', 'tanium'],
  ['Zocdoc', 'greenhouse', 'zocdoc'],
  ['Duolingo', 'greenhouse', 'duolingo'],
  ['Carta', 'greenhouse', 'carta'],
  ['Sweetgreen', 'greenhouse', 'sweetgreen'],
  ['Peloton', 'greenhouse', 'peloton'],
  ['Upstart', 'greenhouse', 'upstart'],
  ['Clover Health', 'greenhouse', 'cloverhealth'],
  ['Fastly', 'greenhouse', 'fastly'],
  ['Render', 'ashby', 'render'],
  ['PagerDuty', 'greenhouse', 'pagerduty'],
  ['Human Interest', 'greenhouse', 'humaninterest'],
  ['BILL', 'greenhouse', 'billcom'],
  ['ClickUp', 'ashby', 'clickup'],
  ['Bandwidth', 'greenhouse', 'bandwidth'],
  ['ZipRecruiter', 'greenhouse', 'ziprecruiter'],
  ['Nextdoor', 'greenhouse', 'nextdoor'],
  ['ChargePoint', 'greenhouse', 'chargepoint'],
  ['Maven Clinic', 'greenhouse', 'mavenclinic'],
  ['Coalition', 'greenhouse', 'coalition'],
  ['GoFundMe', 'greenhouse', 'gofundme'],
  ['Wellfound', 'lever', 'angellist'],
  ['LaunchDarkly', 'greenhouse', 'launchdarkly'],
  ['Squarespace', 'greenhouse', 'squarespace'],
  ['Figure', 'greenhouse', 'figure'],
  ['Vox Media', 'greenhouse', 'voxmedia'],
  ['Omada Health', 'greenhouse', 'omadahealth'],
  ['Jamf', 'greenhouse', 'jamf'],
  ['Tia', 'greenhouse', 'tia'],
  ['Sprout Social', 'greenhouse', 'sproutsocial'],
  ['Pendo', 'greenhouse', 'pendo'],
  ['Wise', 'greenhouse', 'wise'],
  ['Salesloft', 'greenhouse', 'salesloft'],
  ['GoDaddy', 'greenhouse', 'godaddy'],
  ['Webflow', 'ashby', 'webflow'],
  ['ACLU', 'greenhouse', 'aclu'],
  ['Lucid Software', 'greenhouse', 'lucidsoftware'],
  ['Doximity', 'greenhouse', 'doximity'],
  ['Betterment', 'greenhouse', 'betterment'],
  ['FourKites', 'greenhouse', 'fourkites'],
  ["Harry's", 'greenhouse', 'harrys'],
  ['Airtable', 'greenhouse', 'airtable'],
  ['Glossier', 'greenhouse', 'glossier'],
  ['BuzzFeed', 'greenhouse', 'buzzfeed'],
  ['Blend', 'greenhouse', 'blend'],
  ['Bombas', 'greenhouse', 'bombas'],
  ['project44', 'greenhouse', 'project44'],
  ['Khan Academy', 'greenhouse', 'khanacademy'],
  ['Modern Health', 'greenhouse', 'modernhealth'],
  ['Guild', 'greenhouse', 'guild'],
  ['Continental', 'smartrecruiters', 'Continental'],
  ['Avery Dennison', 'smartrecruiters', 'AveryDennison'],
  ['Western Digital', 'smartrecruiters', 'WesternDigital'],
  ['CACI', 'smartrecruiters', 'CACI'],
  // ---- Oracle Recruiting Cloud (verified live 2026-12-24; slug is
  // "{host}/{siteNumber}", site numbers confirmed via recruitingCESites) ----
  ['Ford', 'oracle', 'efds.fa.em5.oraclecloud.com/CX_1'],
  ["Macy's", 'oracle', 'ebwh.fa.us2.oraclecloud.com/CX_1001'],
  ["Bloomingdale's", 'oracle', 'ebwh.fa.us2.oraclecloud.com/CX_1002'],
  ['Adventist Health', 'oracle', 'ecvz.fa.us2.oraclecloud.com/CX'],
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
    case 'oracle': {
      const [host, site] = boardSlug.split('/');
      return `https://${host}/hcmUI/CandidateExperience/en/sites/${site}`;
    }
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
 * - DoorDash/Greenhouse slug 'doordash': 404 (live board is 'doordashusa', seeded above)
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
