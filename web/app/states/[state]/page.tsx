import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import JobCard from '../../../components/JobCard';
import { ROLES, US_STATES, listJobs } from '../../../lib/jobs';

export const revalidate = 600;

interface Props {
  params: Promise<{ state: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { state } = await params;
  const st = US_STATES.find((s) => s.slug === state);
  if (!st) return { title: 'Jobs not found' };
  return {
    title: `Jobs in ${st.name} posted in the last 7 days`,
    description: `Jobs in ${st.name} first posted in the last 7 days, from employers’ own career boards. Verified posted dates — apply directly on the employer’s site and be first.`,
    alternates: { canonical: `https://applyfirst.co/states/${st.slug}` },
  };
}

export default async function StatePage({ params }: Props) {
  const { state } = await params;
  const st = US_STATES.find((s) => s.slug === state);
  if (!st) notFound();

  let jobs: Awaited<ReturnType<typeof listJobs>>['jobs'] = [];
  let total = 0;
  try {
    const res = await listJobs({ state, days: 7, limit: 100 });
    jobs = res.jobs;
    total = res.total;
  } catch {
    jobs = [];
  }

  return (
    <>
      <div className="page-head">
        <h1>Jobs in {st.name} posted in the last 7 days</h1>
        <p>
          {total} role{total === 1 ? '' : 's'} first posted in the last 2
          days. Verified posted dates, direct Apply links to the employer’s
          own site.
        </p>
        <p className="browse-links">
          {Object.entries(ROLES).map(([slug, role]) => (
            <Link key={slug} href={`/states/${st.slug}/${slug}`}>
              {role.label}
            </Link>
          ))}
        </p>
      </div>
      <div className="landing-list">
        {jobs.length === 0 ? (
          <div className="empty-state">
            <h2>No {st.name} jobs posted in the last 7 days</h2>
            <p>
              Nothing new in this window yet. We check employer boards
              throughout the day — check back soon, or{' '}
              <Link href="/">browse all US jobs</Link>.
            </p>
          </div>
        ) : (
          jobs.map((job) => <JobCard key={job.id} job={job} back={`/states/${st.slug}`} />)
        )}
      </div>
    </>
  );
}

export async function generateStaticParams() {
  return US_STATES.map((st) => ({ state: st.slug }));
}
