# GitHub appeal draft — applyfirstjobs (prepared 2026-11-11 evening, not sent)

Account: **applyfirstjobs** · email **connect10xai@gmail.com**
Created and email-verified 2026-11-11. Suspended the same evening when Vercel
tried to connect via GitHub OAuth (redirect to github.com/suspended). No
repositories, code, or content had been published yet — the account was only
minutes old and had done nothing except sign up and verify its email.

## Where to file it
GitHub's Appeal and Reinstatement form (docs.github.com/en/site-policy/
acceptable-use-policies/github-appeal-and-reinstatement). If sign-in is
blocked, use the "Unable to sign in" route to contact GitHub Support first —
after email verification the appeal form becomes accessible. Appeals can be
filed up to 6 months after the decision. Do NOT create a second GitHub
account while appealing — that violates GitHub's terms and complicates
reinstatement. Typical first response reported as 2–5 business days
(secondary source; GitHub itself only promises every legitimate request is
reviewed and answered).

Also check connect10xai@gmail.com (including spam) for GitHub's suspension
message first — it should state the reason and appeal instructions.

## Copy-paste text for the form
> Subject: Request for reinstatement — new account applyfirstjobs flagged in error
>
> Hello GitHub Support,
>
> I created the account "applyfirstjobs" (email connect10xai@gmail.com) on
> November 11, 2026, verified my email, and signed in successfully. Minutes
> later, when I tried to connect the account to Vercel (to host a personal
> jobs website I am building), the account was restricted and I was redirected
> to github.com/suspended.
>
> I have not published any repositories, code, or content, and I have not
> violated GitHub's policies knowingly — the account is brand new and was
> only used to sign up and verify email. I believe this was an automated
> flag on a new account.
>
> I am happy to verify my identity in any way you need and to abide by
> GitHub's Acceptable Use Policies. Please reinstate the account, or let me
> know what I need to do.
>
> Thank you,
> Binny (applyfirstjobs, connect10xai@gmail.com)

## If Binny picks the workaround instead (verified 2026-11-11)
- Vercel: email signup works (vercel.com/signup, "Continue with email"),
  Hobby plan is free, Gmail is an accepted provider. Deploy via Vercel CLI
  instead of the GitHub integration.
- Neon: email signup works (neon.tech, email + password), free tier, no
  credit card required.
- Honest gap: the 2-hourly crawl runs on GitHub Actions
  (.github/workflows/crawl.yml). Without GitHub, the site + database can go
  live but the automatic 2h crawl needs a replacement scheduler until the
  account is restored. A crawl can still be run manually any time
  (`npm run crawl` with DATABASE_URL set, per ~/workspace/applyfirst/README.md).
  Do not promise the 2h cadence on the workaround path until that scheduler
  is settled.
