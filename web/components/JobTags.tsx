import type { Job } from '../lib/jobs';
import { postedLabel } from '../lib/format';

/** Visible detail tags: location, workplace, type, pay, freshness. */
export default function JobTags({ job, showPosted = true }: { job: Job; showPosted?: boolean }) {
  const tags: Array<{ label: string; cls?: string }> = [];
  if (job.location_raw) tags.push({ label: `📍 ${job.location_raw}` });
  if (job.remote) tags.push({ label: 'Remote', cls: 'tag-remote' });
  if (job.workplace_type) tags.push({ label: job.workplace_type });
  if (job.employment_type) tags.push({ label: job.employment_type.replace(/_/g, ' ') });
  if (job.department) tags.push({ label: job.department });
  if (job.salary_text) tags.push({ label: `💰 ${job.salary_text}`, cls: 'tag-pay' });
  if (showPosted) {
    tags.push({
      label: job.first_posted_estimated ? postedLabel(job) : `🆕 ${postedLabel(job)}`,
      cls: 'tag-fresh',
    });
  }
  if (tags.length === 0) return null;
  return (
    <div className="job-tags">
      {tags.map((t) => (
        <span key={t.label} className={`job-tag${t.cls ? ` ${t.cls}` : ''}`}>
          {t.label}
        </span>
      ))}
    </div>
  );
}
