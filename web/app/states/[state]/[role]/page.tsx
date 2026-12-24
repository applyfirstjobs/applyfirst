import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import JobCard from '../../../../components/JobCard';
import { ROLES, US_STATES, listJobs } from '../../../../lib/jobs';

export const revalidate = 600;

interface Props {
  params: Promise<{ state: string; role: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { state, role } = await params;
  const st = US_STATES.find((s) => s.slug === state);
  const roleDef = ROLES[role];
  if (!st || !roleDef) return { title: 'Jobs not found' };
  return {
    title: `${roleDef.label} jobs in ${st.name} posted in the last 2 days`,
    description: `${roleDef.label} roles in ${st.name} first posted in the last 2 days, from employers’ own career boards. Apply directly on the employer’s site.`,
    alternates: { canonical: `https://applyfirst.co/states/${st.slug}/${role}` },
  };
}

export default async function StateRolePage({ params }: Props) {
  const { state, role } = await params;
  const st = US_STATES.find((s) => s.slug === state);
  const roleDef = ROLES[role];
  if (!st || !roleDef) notFound();

  let jobs: Awaited<ReturnType<typeof listJobs>>['jobs'] = [];
  let total = 0;
  try {
    const res = await listJobs({ state, role, days: 2, limit: 100 });
    jobs = res.jobs;
    total = res.total;
  } catch {
    jobs = [];
  }

  return (
    <>
      <div className="page-head">
        <h1>
          {roleDef.label} jobs in {st.name}
        </h1>
        <p>
          {total} role{total === 1 ? '' : 's'} first posted in the last 2
          days. Verified posted dates, direct Apply links to the employer’s
          own site.
        </p>
      </div>
      <div className="landing-list">
        {jobs.length === 0 ? (
          <div className="empty-state">
            <h2>
              No {roleDef.label.toLowerCase()} jobs in {st.name} posted in
              the last 2 days
            </h2>
            <p>
              Nothing new in this window yet. We check employer boards
              throughout the day — check back soon, or{' '}
              <Link href={`/states/${st.slug}`}>see all {st.name} jobs</Link>.
            </p>
          </div>
        ) : (
          jobs.map((job) => (
            <JobCard key={job.id} job={job} back={`/states/${st.slug}/${role}`} />
          ))
        )}
      </div>
    </>
  );
}
