import type { Job } from '../lib/jobs';
import { postedLabel, validSalary } from '../lib/format';

/**
 * Visible detail tags. Every tag is a fact from the employer's own posting
 * (nothing inferred), and hovering/focusing a tag explains what it means
 * and where it came from.
 */
export default function JobTags({ job, showPosted = true }: { job: Job; showPosted?: boolean }) {
  const tags: Array<{ label: string; tip: string; cls?: string }> = [];
  if (job.location_raw) {
    tags.push({
      label: `📍 ${job.location_raw}`,
      tip: 'Location exactly as listed by the employer on their career site.',
    });
  }
  if (job.remote) {
    tags.push({
      label: 'Remote',
      cls: 'tag-remote',
      tip: 'The employer lists this role as remote.',
    });
  }
  if (job.workplace_type) {
    tags.push({
      label: job.workplace_type,
      tip: 'Workplace type (remote / hybrid / on-site) as listed by the employer.',
    });
  }
  if (job.employment_type) {
    tags.push({
      label: job.employment_type.replace(/_/g, ' '),
      tip: 'Employment type (full-time, part-time, contract…) as listed by the employer.',
    });
  }
  if (job.department) {
    tags.push({
      label: job.department,
      tip: 'Department/team as listed by the employer.',
    });
  }
  const salary = validSalary(job.salary_text);
  if (salary) {
    tags.push({
      label: `💰 ${salary}`,
      cls: 'tag-pay',
      tip: 'Pay range published by the employer in the job posting. We never estimate pay.',
    });
  }
  if (showPosted) {
    tags.push({
      label: job.first_posted_estimated ? postedLabel(job) : `🆕 ${postedLabel(job)}`,
      cls: 'tag-fresh',
      tip: job.first_posted_estimated
        ? 'This employer does not publish a posted date, so we show when our crawler first found the job.'
        : 'When the employer first posted this job, from their own career site — verified, not guessed.',
    });
  }
  if (tags.length === 0) return null;
  return (
    <div className="job-tags">
      {tags.map((t) => (
        <span
          key={t.label}
          className={`job-tag${t.cls ? ` ${t.cls}` : ''}`}
          data-tip={t.tip}
          title={t.tip}
          tabIndex={0}
        >
          {t.label}
        </span>
      ))}
    </div>
  );
}
