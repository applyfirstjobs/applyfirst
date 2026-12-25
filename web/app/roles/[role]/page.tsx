import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import JobCard from '../../../components/JobCard';
import { ROLES, TOP_CITIES, listJobs } from '../../../lib/jobs';

export const revalidate = 600;

interface Props {
  params: Promise<{ role: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { role } = await params;
  const roleDef = ROLES[role];
  if (!roleDef) return { title: 'Jobs not found' };
  return {
    title: `${roleDef.label} jobs posted in the last 7 days — latest openings`,
    description: `The latest ${roleDef.label.toLowerCase()} jobs across the US, first posted in the last 7 days on employers' own career boards. Recent openings with verified posted dates — apply directly and be first.`,
    alternates: { canonical: `https://applyfirst.co/roles/${role}` },
  };
}

export default async function RolePage({ params }: Props) {
  const { role } = await params;
  const roleDef = ROLES[role];
  if (!roleDef) notFound();

  let jobs: Awaited<ReturnType<typeof listJobs>>['jobs'] = [];
  let total = 0;
  try {
    const res = await listJobs({ role, days: 7, limit: 100 });
    jobs = res.jobs;
    total = res.total;
  } catch {
    jobs = [];
  }

  return (
    <>
      <div className="page-head">
        <h1>Latest {roleDef.label} jobs</h1>
        <p>
          {total} recent opening{total === 1 ? '' : 's'} first posted in the
          last 7 days across the US. Fresh jobs only — verified posted dates,
          direct Apply links to the employer’s own site.
        </p>
        <p className="browse-links">
          {TOP_CITIES.slice(0, 12).map((c) => (
            <Link key={c.slug} href={`/roles/${role}/${c.slug}`}>
              {c.slug === 'remote' ? 'Remote' : c.label}
            </Link>
          ))}
        </p>
      </div>
      <div className="landing-list">
        {jobs.length === 0 ? (
          <div className="empty-state">
            <h2>No fresh {roleDef.label.toLowerCase()} jobs in the last 7 days</h2>
            <p>
              Nothing new in this window yet. We check employer boards
              throughout the day — check back soon, or{' '}
              <Link href="/">browse all US jobs</Link>.
            </p>
          </div>
        ) : (
          jobs.map((job) => <JobCard key={job.id} job={job} back={`/roles/${role}`} />)
        )}
      </div>
    </>
  );
}

export async function generateStaticParams() {
  return Object.keys(ROLES).map((role) => ({ role }));
}
