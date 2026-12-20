/**
 * Display helpers. One honesty rule lives here:
 * a job whose posted date is estimated (Workday relative dates) is shown as
 * "First seen", never as "Posted". The label decision for first-seen sources
 * is pending with the product owner; the honest default is implemented and
 * the label is this single constant, so it can be changed in one place.
 */

export const FIRST_SEEN_LABEL = 'First seen';

export interface JobLike {
  first_posted_at: string | Date;
  first_posted_estimated: boolean;
  first_seen_at: string | Date;
}

/** "Posted 5h ago" for verified dates, "First seen 5h ago" for estimates. */
export function postedLabel(job: JobLike, now: Date = new Date()): string {
  const date = new Date(job.first_posted_estimated ? job.first_seen_at : job.first_posted_at);
  const diffMs = now.getTime() - date.getTime();
  const hours = Math.max(0, Math.floor(diffMs / 3_600_000));
  const age = hours < 1 ? 'just now' : hours < 24 ? `${hours}h ago` : `${Math.floor(hours / 24)}d ago`;
  return job.first_posted_estimated ? `${FIRST_SEEN_LABEL} ${age}` : `Posted ${age}`;
}

/** Short date for metadata, e.g. "Nov 11, 2026". */
export function shortDate(d: string | Date): string {
  // Pin to a US timezone: the server runs in UTC, so without this an
  // evening-Pacific first-seen time renders as tomorrow's date.
  return new Date(d).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'America/Los_Angeles',
  });
}

export function slugify(s: string): string {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/** Strip HTML tags to plain text (for meta descriptions and chip matching). */
export function htmlToText(html: string | null | undefined): string {
  if (!html) return '';
  return html
    .replace(/<[^>]*>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}
