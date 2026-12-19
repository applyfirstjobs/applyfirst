import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import JobCard from '../../../../components/JobCard';
import { ROLES, TOP_CITIES, listJobs } from '../../../../lib/jobs';

export const revalidate = 600;

interface Props {
  params: Promise<{ role: string; city: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { role, city } = await params;
  const roleDef = ROLES[role];
  const cityDef = TOP_CITIES.find((c) => c.slug === city);
  if (!roleDef || !cityDef) return { title: 'Jobs not found' };
  const place = cityDef.slug === 'remote' ? 'Remote (US)' : cityDef.label;
  return {
    title: `${roleDef.label} jobs in ${place} posted in the last 2 days`,
    description: `${roleDef.label} roles in ${place} first posted in the last 2 days, from employers’ own career boards. Apply directly on the employer’s site.`,
  };
}

export default async function RoleCityPage({ params }: Props) {
  const { role, city } = await params;
  const roleDef = ROLES[role];
  const cityDef = TOP_CITIES.find((c) => c.slug === city);
  if (!roleDef || !cityDef) notFound();

  const place = cityDef.slug === 'remote' ? 'Remote (US)' : cityDef.label;
  let jobs: Awaited<ReturnType<typeof listJobs>>['jobs'] = [];
  let total = 0;
  try {
    const res = await listJobs({ role, city, days: 2, limit: 100 });
    jobs = res.jobs;
    total = res.total;
  } catch {
    jobs = [];
  }

  return (
    <>
      <div className="page-head">
        <h1>
          {roleDef.label} jobs in {place}
        </h1>
        <p>
          {total} role{total === 1 ? '' : 's'} first posted in the last 2 days.
          Verified posted dates, direct Apply links to the employer’s own site.
        </p>
      </div>
      <div className="landing-list">
        {jobs.length === 0 ? (
          <div className="empty-state">
            <h2>
              No {roleDef.label.toLowerCase()} jobs in {place} posted in the
              last 2 days
            </h2>
            <p>
              Nothing new in this window yet. The crawler checks every employer
              board every 2 hours — check back soon.
            </p>
          </div>
        ) : (
          jobs.map((job) => <JobCard key={job.id} job={job} preserve={`?days=2`} />)
        )}
      </div>
    </>
  );
}

/** Pre-render the role × city combinations for SEO. */
export async function generateStaticParams() {
  const params: Array<{ role: string; city: string }> = [];
  for (const role of Object.keys(ROLES)) {
    for (const city of TOP_CITIES) {
      params.push({ role, city: city.slug });
    }
  }
  return params;
}
