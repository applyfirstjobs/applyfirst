# ApplyFirst — applyfirst.co

Jobs posted in the last **2 days only**, so jobseekers can be first to apply.
All data is real, from employers' own career boards, with verified posted dates
and direct individual Apply links to the exact job page on the company's own
career site — never a list/search page, never a 404, never an aggregator.

This is a standalone codebase (NOT a Muse artifact). It deploys to real hosting:
**Vercel + managed Postgres** is the intended target. Nothing here deploys
itself, creates accounts, or touches DNS — those steps are in
[Deployment](#deployment) and need a human with the credentials.

## The product rules (non-negotiable)

1. **2-day window, always.** A job is listed only if its employer-verified
   first-posted date is within the last 2 days. Anything older is purged.
2. **Real posted dates only.** Greenhouse: `first_published` — **never**
   `updated_at` (it refreshes when a job is edited and would resurrect old
   jobs). Ashby: `publishedAt`. Lever: `createdAt`. SmartRecruiters:
   `releasedDate`. Workable: `published_on`. Workday: `postedOn` is a
   *relative* string ("Posted Today") — parsed against the crawl date and
   flagged `first_posted_estimated = true`.
3. **Verified Apply links.** Every stored Apply URL is fetched before it is
   listed: HTTP 200, the final URL must contain the job id/slug, and the page
   must not say "no longer available". Anything else is dropped.
4. **Pay only as listed.** Salary text is shown only when the employer
   publishes it (e.g. Ashby `compensationTierSummary`). Never inferred.
5. **No aggregators.** No Indeed/LinkedIn scraping, no job-board copies.
   Sources are companies' own ATS boards only.
6. **No demo data.** If a source returns nothing, the site shows an honest
   empty state. There is no seed/fake job anywhere in this repo.

## Layout

```
applyfirst/
├── crawler/        Node/TypeScript service. Fetches the 6 ATS platforms,
│                   filters to the 2-day window, verifies Apply URLs,
│                   stores jobs in Postgres. Runs on a schedule (every 2h).
├── web/            Next.js 15 App Router site, server-rendered for SEO.
│                   Two-pane: search + 1-day/2-day pills on top, job list
│                   left, job detail right. Per-job, per-company and
│                   per-role/city pages, JobPosting structured data,
│                   sitemap.xml, robots.txt.
├── .github/workflows/crawl.yml   GitHub Actions: runs the crawler every 2h.
└── .env.example    Every variable both parts need.
```

## Quick start (local)

Prerequisites: Node 20+, a Postgres database (local `postgres` or a managed
one). No accounts are created by these steps.

```bash
# 1. Install
npm install                 # installs crawler/ and web/ (npm workspaces)

# 2. Configure
cp .env.example .env        # fill in DATABASE_URL (see below)

# 3. Run one crawl (creates the schema, seeds the source list, crawls,
#    verifies Apply URLs, purges anything older than 2 days)
npm run crawl

# 4. Run the site
npm run dev:web             # http://localhost:3000
```

`DATABASE_URL` is a standard Postgres connection string, e.g.
`postgres://user:password@localhost:5432/applyfirst`.

### Environment variables

| Variable | Default | What it does |
|---|---|---|
| `DATABASE_URL` | — (required) | Postgres connection string, shared by crawler and web. |
| `LOCATION_SCOPE` | `US` | `US` = all US jobs. `BAY_AREA` = Bay Area only. **Single switch** — change this one value and the whole pipeline follows. |
| `WINDOW_DAYS` | `2` | Freshness window in days. Do not raise above 2 without a product decision — the 2-day promise is the brand. |
| `CRAWL_CONCURRENCY` | `8` | How many source boards are fetched in parallel. |
| `APPLY_VERIFY_TIMEOUT_MS` | `10000` | Timeout for each Apply-URL check. |
| `USER_AGENT` | `ApplyFirstBot/1.0 (+https://applyfirst.co)` | Sent on every crawler request. |

## The crawler

`crawler/src/`:

- `config.ts` — env parsing, US-state and Bay Area city lists, the single
  `LOCATION_SCOPE` switch.
- `sources.ts` — the seeded source list (~91 company boards across the 6
  platforms) plus the documented exclusions.
- `fetchers/*.ts` — one module per ATS platform. Each returns raw jobs with
  a verified first-posted date or drops the job.
- `location.ts` — parses a free-text location into city/state/country/remote
  and decides whether it matches the configured scope.
- `verify.ts` — fetches every Apply URL and rejects dead, wrong or
  list-page URLs.
- `db.ts` — Postgres schema (`sources`, `jobs`) and upserts.
- `crawl.ts` / `index.ts` — orchestration and CLI entry point.

Run it manually any time with `npm run crawl`. In production it runs on a
schedule (GitHub Actions, every 2 hours — see `.github/workflows/crawl.yml`).

### Sources

Seeded from the FreshPulse prototype's verified board list (91 boards,
last verified live Nov 1–11, 2026). Every seeded board has
`verified: 'prototype'` in `sources.ts` — the first production crawl
re-verifies each one and disables any that 404 or return no usable feed.

**Excluded on purpose (verified broken, do not re-add without checking):**
DoorDash/Greenhouse, Scale AI/Ashby, Anthropic/Ashby — all 404.
(Scale AI on Greenhouse works and is seeded; Anthropic on Greenhouse works
and is seeded. It is the *Ashby* boards for those two that are broken.)

**Platform notes / known issues:**

- **Ashby** — the documented public Job Board API
  (`GET https://api.ashbyhq.com/job-board-api/job-board/{slug}?includeCompensation=true`)
  returned **HTTP 401 from our probe environment on 2026-11-11** (curl and a
  browser fetch both). The FreshPulse prototype crawls Ashby boards
  successfully from the Muse runtime, so the endpoint is real — this may be
  egress-IP/TLS-fingerprint filtering. The fetcher implements the documented
  endpoint; **verify Ashby on the first production run** and, if it still
  401s, use the front-end's own data endpoint or an Ashby API key instead.
  Ashby boards are marked `verified: 'prototype'` (board slugs confirmed)
  with this endpoint caveat in the code.
- **Workday** — the list API is
  `POST https://{tenant}.wd5.myworkdayjobs.com/wday/cxs/{tenant}/{site}/jobs`
  (verified live against NVIDIA, Nov 11, 2026). `postedOn` is relative
  ("Posted Today" / "Posted 3 Days Ago"), so dates are **estimates** and
  stored with `first_posted_estimated = true`. `locationsText` is often
  "N Locations" — those jobs are kept in US scope with
  `location_verified = false` and dropped in Bay Area scope (location can't
  be confirmed). The site labels estimated dates as "First seen", never as
  a verified posted date.
- **SmartRecruiters** — the public postings API returns `releasedDate` but
  no direct apply URL, so the fetcher builds the canonical URL
  `https://jobs.smartrecruiters.com/{Company}/{id}-{slug}` and the
  verification step confirms it resolves to the real job page.
- **Lever** — `createdAt` (epoch ms) is the posting date; `hostedUrl` is
  the individual job page, `applyUrl` is the same URL + `/apply`.

## The website

Next.js 15, App Router, server components reading Postgres directly
(no API layer in between, no client-side fetching of job data).

- `/` — home: search, 1-day / 2-day filter pills, job list left, job detail
  right. `?scope=bay-area` switches the location filter for browsing
  (independent of the crawler's `LOCATION_SCOPE`).
- `/jobs/[slug]` — one stable URL per job, with JobPosting structured data.
  `datePosted` is emitted **only** when the posted date is employer-verified;
  estimated dates are shown as "First seen" and never fed to Google as a
  posted date.
- `/companies/[slug]` — per-company landing page with that company's fresh jobs.
- `/roles/[role]/[city]` — per-role × per-city landing pages
  (e.g. `/roles/product-manager/san-francisco`).
- `/sitemap.xml`, `/robots.txt` — generated from the live database.
- Tech-stack chips on job detail pages come from **literal term matching**
  against the employer's description text only (see `web/lib/chips.ts`) —
  a term appears only if the employer actually wrote it.
- "Pay as listed by \<Company\>" box appears only when the employer lists pay.

Pages render an honest empty state when the database has no jobs in the
window — never placeholder listings.

## Deployment

Target: **Vercel (web) + managed Postgres (Neon / Supabase / Railway)**.
Nothing below is automated in this repo; each step needs the account owner.

1. **Database** — create a managed Postgres database; copy its connection
   string into `DATABASE_URL`.
2. **Web** — create a Vercel project from this repo's `web/` directory
   (or import the repo and set the root directory to `web/`). Set
   `DATABASE_URL` in Vercel's environment variables. Deploy.
3. **Crawler schedule** — the repo includes `.github/workflows/crawl.yml`
   (every 2 hours). Add `DATABASE_URL` as a GitHub Actions secret and enable
   Actions on the repo. Alternative: any cron host that can run
   `npm run crawl` with `DATABASE_URL` set (VPS cron, Railway cron).
   First run: `npm run crawl` once manually to create the schema and seed
   sources before the site has any data.
4. **DNS** — domain `applyfirst.co` is registered at GoDaddy. Point it at
   Vercel (Vercel's "Add domain" flow gives the exact records — typically an
   `A` record to Vercel's IP and/or a `CNAME` for `www`). Do not change DNS
   until the Vercel deployment is live and healthy.
5. **Verify** — after first deploy: open the site, confirm jobs are listed,
   spot-check 2–3 Apply links, check `/sitemap.xml` and Google Search
   Console (submit the sitemap; verify JobPosting markup with the Rich
   Results Test).

## What's still missing / next steps

- [ ] Hosting + database accounts (human step — see Deployment).
- [ ] DNS pointing for applyfirst.co (after Vercel is live).
- [ ] Ashby endpoint verification on first production run (see above).
- [ ] First production crawl + spot-check of Apply links.
- [ ] Google Search Console + analytics.
- [ ] Mega-cap direct sources (Microsoft/Netflix via Eightfold, Uber via
      Oracle Recruiting Cloud, Amazon via `search.json`, Apple via
      server-rendered search, Google/Tesla as "first seen") — audited
      Nov 7, 2026, not yet implemented. Meta is a terms-of-service decision
      (robots.txt prohibits automated collection without written permission).
- [ ] Email job alerts (daily "new jobs in your role/city") — the retention
      loop; not built yet.
- [ ] Workday location detail fetching for multi-location postings
      (currently kept with `location_verified = false` in US scope).
