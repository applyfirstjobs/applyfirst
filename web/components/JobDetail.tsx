import sanitizeHtml from 'sanitize-html';
import type { Job } from '../lib/jobs';
import { techChips } from '../lib/chips';
import { decodeHtmlEntities, postedLabel, shortDate } from '../lib/format';

const ALLOWED_TAGS = [
  'p', 'br', 'strong', 'b', 'em', 'i', 'u', 'ul', 'ol', 'li',
  'h1', 'h2', 'h3', 'h4', 'a', 'span', 'div', 'blockquote',
];

export default function JobDetail({ job }: { job: Job }) {
  const chips = techChips(job.description_html);
  const cleanDescription = job.description_html
    ? sanitizeHtml(decodeHtmlEntities(job.description_html), {
        allowedTags: ALLOWED_TAGS,
        allowedAttributes: { a: ['href', 'target', 'rel'] },
      })
    : null;

  return (
    <article className="detail-pane">
      <h1>{job.title}</h1>
      <p className="detail-company">{job.company}</p>
      <p className="detail-meta">
        {job.location_raw || 'Location not listed'}
        {job.department ? ` · ${job.department}` : ''}
        {job.team ? ` · ${job.team}` : ''}
        {job.workplace_type ? ` · ${job.workplace_type}` : ''}
        <br />
        {job.first_posted_estimated ? (
          <>
            First seen {shortDate(job.first_seen_at)} — this employer does not
            publish a posted date, so we show when our crawler first found it.
          </>
        ) : (
          <>Posted {shortDate(job.first_posted_at)} · {postedLabel(job)}</>
        )}
      </p>

      <a
        className="apply-btn"
        href={job.apply_url}
        target="_blank"
        rel="noopener noreferrer"
      >
        Apply on {job.company}’s site →
      </a>
      <p className="apply-note">
        Opens the exact job page on the employer’s own career site.
      </p>

      {job.salary_text ? (
        <div className="pay-box">
          <div className="pay-label">Pay as listed by {job.company}</div>
          <div className="pay-value">{job.salary_text}</div>
        </div>
      ) : null}

      {chips.length > 0 ? (
        <div className="chips">
          {chips.map((chip) => (
            <span key={chip} className="chip">{chip}</span>
          ))}
        </div>
      ) : null}

      {cleanDescription ? (
        <div
          className="description"
          dangerouslySetInnerHTML={{ __html: cleanDescription }}
        />
      ) : (
        <p className="description">
          The employer’s full description is on the job page — use the Apply
          button above to read it on {job.company}’s site.
        </p>
      )}
    </article>
  );
}
