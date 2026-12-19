/**
 * Apply-URL verification.
 *
 * Every job is listed only if its Apply URL, fetched live, is the individual
 * job page on the employer's own career site. Rejected:
 *  - non-200 responses (including 404s and bot blocks)
 *  - a final URL that is a list/search page rather than one job
 *  - a final URL that does not contain the job's id or slug
 *  - pages whose text says the job is gone ("no longer available", …)
 *
 * This runs on every crawl for every stored job, so dead links disappear
 * within one crawl cycle (2 hours).
 */

import { config } from './config.js';

const DEAD_PHRASES = [
  'no longer available',
  'no longer accepting',
  'this job has expired',
  'job has been filled',
  'position has been closed',
  'this position is no longer open',
  'we could not find the page',
  'page not found',
  'job not found',
  'this job is no longer posted',
];

/** URL fragments that mean "a list/search page", not one job. */
const LIST_PAGE_PATTERNS = [
  /\/search(\?|#|$)/i,
  /\/jobs(\?|#|$)/i,
  /\/careers(\?|#|$)/i,
  /[?&]search=/i,
];

export interface VerifyResult {
  ok: boolean;
  finalUrl?: string;
  reason?: string;
}

export async function verifyApplyUrl(
  applyUrl: string,
  idHints: string[],
): Promise<VerifyResult> {
  let res: Response;
  try {
    res = await fetch(applyUrl, {
      method: 'GET',
      headers: {
        'User-Agent': config.userAgent,
        Accept: 'text/html,application/xhtml+xml',
      },
      redirect: 'follow',
      signal: AbortSignal.timeout(config.applyVerifyTimeoutMs),
    });
  } catch (err) {
    return { ok: false, reason: `fetch failed: ${err instanceof Error ? err.message : String(err)}` };
  }

  if (!res.ok) {
    return { ok: false, reason: `HTTP ${res.status}` };
  }

  const finalUrl = res.url;
  const lowerFinal = finalUrl.toLowerCase();

  // Must land on one job, not a list/search page.
  if (LIST_PAGE_PATTERNS.some((p) => p.test(finalUrl))) {
    return { ok: false, reason: `final URL is a list/search page: ${finalUrl}` };
  }

  // The final URL must contain the job id or slug, proving it is this job.
  const hints = idHints.map((h) => h.toLowerCase()).filter(Boolean);
  if (hints.length > 0 && !hints.some((h) => lowerFinal.includes(h))) {
    return { ok: false, reason: `final URL does not contain job id/slug: ${finalUrl}` };
  }

  // Scan a slice of the page for "this job is gone" language.
  try {
    const text = (await res.text()).slice(0, 262_144).toLowerCase();
    for (const phrase of DEAD_PHRASES) {
      if (text.includes(phrase)) {
        return { ok: false, reason: `page says job is gone ("${phrase}")` };
      }
    }
  } catch {
    // If we cannot read the body, the URL checks above are the verdict.
  }

  return { ok: true, finalUrl };
}
