import Link from 'next/link';
import type { Job } from '../lib/jobs';
import CompanyLogo from './CompanyLogo';
import JobTags from './JobTags';

interface Props {
  job: Job;
  /** Search-results URL to return to from the job page. */
  back?: string;
  /** Direct href override (homepage two-pane selection). */
  href?: string;
  selected?: boolean;
}

export default function JobCard({ job, back, href, selected }: Props) {
  const url =
    href ??
    (back
      ? `/jobs/${job.slug}?back=${encodeURIComponent(back)}`
      : `/jobs/${job.slug}`);
  return (
    <Link href={url} scroll={href ? false : undefined} className={`job-card${selected ? ' selected' : ''}`}>
      <CompanyLogo company={job.company} />
      <div className="job-card-body">
        <h3>{job.title}</h3>
        <div className="company">{job.company}</div>
        <JobTags job={job} />
      </div>
    </Link>
  );
}
