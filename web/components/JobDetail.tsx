import Link from 'next/link';
import sanitizeHtml from 'sanitize-html';
import type { Job } from '../lib/jobs';
import { slugify } from '../lib/format';
import { techChips } from '../lib/chips';
import { decodeHtmlEntities, postedLabel, shortDate, validSalary } from '../lib/format';
import CompanyLogo from './CompanyLogo';
import JobTags from './JobTags';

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
      <div className="detail-header">
        <CompanyLogo company={job.company} size={56} />
        <div className="detail-header-body">
          <h1>{job.title}</h1>
          <p className="detail-company">
            <Link href={`/companies/${slugify(job.company)}`}>{job.company}</Link>
            {' · '}
            {job.first_posted_estimated ? (
              <>First seen {shortDate(job.first_seen_at)} (employer publishes no posted date)</>
            ) : (
              <>Posted {shortDate(job.first_posted_at)} · {postedLabel(job)}</>
            )}
          </p>
          <JobTags job={job} showPosted={false} />
        </div>
        <a
          className="apply-btn"
          href={job.apply_url}
          target="_blank"
          rel="noopener noreferrer"
        >
          Apply on {job.company}’s site →
        </a>
      </div>
      {validSalary(job.salary_text) ? (
        <div className="pay-box">
          <div className="pay-label">Pay as listed by {job.company}</div>
          <div className="pay-value">{validSalary(job.salary_text)}</div>
        </div>
      ) : null}

      {chips.length > 0 ? (
        <div className="skills-section">
          <div className="skills-label">Skills mentioned in the posting</div>
          <div className="chips">
          {chips.map((chip) => (
            <span
              key={chip}
              className="chip"
              data-tip={`"${chip}" is mentioned in the employer's job description.`}
              title={`"${chip}" is mentioned in the employer's job description.`}
              tabIndex={0}
            >
              {chip}
            </span>
          ))}
          </div>
        </div>
      ) : null}

      <h2 className="detail-section-title">About the job</h2>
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

      <a
        className="apply-btn"
        href={job.apply_url}
        target="_blank"
        rel="noopener noreferrer"
      >
        Apply on {job.company}’s site →
      </a>
    </article>
  );
}
