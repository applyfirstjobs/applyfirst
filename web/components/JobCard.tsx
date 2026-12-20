import Link from 'next/link';
import type { Job } from '../lib/jobs';
import { postedLabel } from '../lib/format';

interface Props {
  job: Job;
  /** Search-results URL to return to from the job page. */
  back?: string;
}

export default function JobCard({ job, back }: Props) {
  const href = back
    ? `/jobs/${job.slug}?back=${encodeURIComponent(back)}`
    : `/jobs/${job.slug}`;
  const location = job.location_raw || 'Location not listed';
  return (
    <Link href={href} className="job-card">
      <h3>{job.title}</h3>
      <div className="company">{job.company}</div>
      <div className="meta">
        {location}
        {job.workplace_type ? ` · ${job.workplace_type}` : ''}
        {job.employment_type ? ` · ${job.employment_type}` : ''}
      </div>
      <div className={`posted${job.first_posted_estimated ? ' first-seen' : ''}`}>
        {postedLabel(job)}
      </div>
    </Link>
  );
}
