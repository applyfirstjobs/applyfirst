# Crawl scheduler options — ApplyFirst without GitHub
Prepared 2026-11-11 evening. Follow-on to `github-appeal-draft.md`, which
left one honest gap: on the workaround path (Vercel + Neon via email
signup, no GitHub), the site and database can go live but the 2-hourly
crawl has no scheduler, because it currently runs on GitHub Actions
(`.github/workflows/crawl.yml`, every 2h, `npm run crawl` with
`DATABASE_URL`). This note closes that gap.

## What the crawl needs
- Runs `npm run crawl` from `~/workspace/applyfirst/crawler/` with
  `DATABASE_URL` set (same Neon Postgres the site uses). No new code
  needed for any option that runs a shell command.
- FreshPulse's equivalent crawl takes ~90s when parallelised; the
  ApplyFirst crawl also verifies every Apply URL, so budget a few
  minutes per run. 12 runs/day = ~360 runs/month.
- The 2-day window is forgiving: even a once-daily crawl keeps every
  listing inside the window — jobs just surface up to ~24h late. The
  2h cadence is about being first, not about correctness.

## Option A (recommended for the workaround): Railway cron — ~$5/mo
- Railway has native cron services: a service that runs a command on a
  cron schedule, billed only for compute used during each run.
- Cost: Hobby is $5/mo including $5 of usage. A few-minutes crawl,
  12x/day, at Railway's metered rates (~$20/vCPU-mo, ~$10/GB-mo) works
  out to well under $1/mo of compute — comfortably inside the $5 credit.
  (Rates from Railway pricing pages as reported Nov 2026; re-check at
  signup. A one-time $5 trial credit exists for new accounts.)
- No GitHub needed: Railway deploys from local code via its CLI, same
  as Vercel CLI — the repo in `~/workspace/applyfirst/` is the source.
- Setup: create Railway project (email signup), add a cron service
  running `npm run crawl` every 2h with `DATABASE_URL` set, point it at
  the same Neon database. No code changes.
- Downside: first paid piece of the stack ($5/mo). Everything else on
  the workaround path stays free.

## Option B (free, needs a small build): secured crawl route + free external scheduler
- Build a secured `POST /api/crawl` route in the Next.js app that runs
  the crawler (or triggers it), guarded by a `CRON_SECRET` header.
- Then any free external scheduler pings it every 2h — e.g.
  cron-job.org (free tier) or Google Cloud Scheduler (3 jobs free).
- Catch: Vercel Hobby functions cap at 300s per run, so the crawl must
  finish inside 5 minutes — plausible given FreshPulse's ~90s crawl,
  but untested for ApplyFirst; the first run must be timed. If it
  overruns, this option fails and Option A (or C) is needed.
- This route is also what Vercel Cron would call, so building it keeps
  Option C open.

## Option C: Vercel Pro cron — $20/mo, and still needs the route
- Vercel Cron on Hobby runs at most **once per day** (and a more
  frequent schedule fails the deploy). That cannot do the 2h cadence.
- Pro ($20/mo) allows cron down to once a minute — but Vercel Cron only
  GETs a path on the deployment, so the `/api/crawl` route from Option B
  still has to be built first.
- Verdict: the most expensive route to the same outcome as A. Only
  worth it if Binny wants everything on Vercel for simplicity.

## Option D (free stopgap, not production): daily + manual
- Vercel Hobby's once-daily cron (after building the route) plus manual
  `npm run crawl` runs whenever Binny wants fresh data. Keeps the site
  correct, just slower to surface new jobs.
- Muse running the crawl on a 2-hourly schedule from here is NOT
  recommended as production: Binny is on the free plan and Muse already
  told him (Nov 7) it can't be the production crawler for a public
  site — the compute has to live with the site's own hosting.

## Recommendation
If Binny picks the workaround: go with **Option A (Railway cron, $5/mo)**
— it is the only option that keeps the true 2h cadence with zero new
code and no GitHub. If he wants to stay $0 while appealing, **Option D**
(daily + manual) keeps the site honest until GitHub is restored, and
the appeal (Option: GitHub Actions, $0) remains the intended end state.
Do NOT promise the 2h cadence on any free Vercel path — Hobby cron is
daily-only, verified against Vercel's published limits (Nov 2026).

## Sources checked 2026-11-11
- Vercel Cron Hobby limit (once/day max; Pro once/minute): Vercel docs
  as summarised by multiple Nov 2026 write-ups, e.g.
  https://www.cronwave.com/vercel-cron/ and
  https://ownkube.io/compare/is-vercel-free
- Railway native cron + Hobby $5/mo incl. $5 usage; metered rates
  $20/vCPU-mo, $10/GB-mo: https://aipriceradar.com/tool/railway-pricing
  and https://getcostiq.com/pricing/railway/ (secondary sources; verify
  at signup — Railway changes terms without notice)
- Crawl command and GitHub Actions schedule:
  `~/workspace/applyfirst/README.md` and
  `~/workspace/applyfirst/.github/workflows/crawl.yml`
- FreshPulse crawl duration (~90s parallelised): project memory, Nov 1

## Verification 2026-11-12 — Railway's own pricing page (railway.com/pricing)
Checked live 2026-11-12. Confirms Option A, with two clarifications:
- **$5 Hobby is a usage credit, not a flat fee.** Hobby includes $5 of
  usage/mo; if usage is <= $5 the bill is $5, if it exceeds $5 the bill
  is the total usage. Official per-second rates: CPU $0.00000772/vCPU-s
  (~$20.29/vCPU-mo), memory $0.00000386/GB-s (~$10.14/GB-mo).
  Crawl-only cost at 12 runs/day: ~$0.38/mo (3 min/run, 0.5 vCPU /
  0.5 GB) to ~$1.25/mo (5 min/run, 1 vCPU / 1 GB) — comfortably inside
  the $5 credit, so **cron-only on Railway = $5/mo flat**.
- **Cron-only, not all-in-one, at $5.** An always-on web service or
  Postgres at 0.25 vCPU / 0.5 GB costs ~$10.14/mo raw each, so moving
  the web + database to Railway too would push the bill to roughly
  $10–25/mo. Keep the split as planned: Vercel (free) for the web,
  Neon (free) for Postgres, Railway Hobby only for the cron service.
- **Cron mechanics confirmed** (docs.railway.com/cron-jobs): a cron
  service runs its start command on a crontab expression, must
  terminate on completion (the crawler does — `npm run crawl` exits),
  schedules are UTC, runs must be >= 5 min apart. 2-hourly = `0 */2
  * * *`. Hobby allows 50 cron jobs/project. Railway's feature list
  confirms "Local repo deployment with the Railway CLI" — no GitHub
  needed to deploy.
- **Oct 2026 security incident — resolved, with a caveat at signup.**
  Railway disclosed Oct 21 that an attacker decrypted env vars for up
  to 1.85% of workspaces; builds were paused, then restored for all
  plans by Oct 22, signups reopened Nov 2, and a full postmortem was
  published Nov 10 (builds now run on dedicated ephemeral VMs). At the
  Nov 2 reopening, new customers had to subscribe to a paid plan
  before deploying and free-trial deployments were temporarily
  unavailable — so expect to go straight to Hobby ($5/mo) at signup
  rather than trialling free, and re-check that at signup. Nothing in
  ApplyFirst's stack (no secrets beyond DATABASE_URL) is high-risk
  here, but rotate DATABASE_URL if it was ever stored on Railway
  before — it was not.
