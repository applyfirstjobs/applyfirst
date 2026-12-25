import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import JobCard from '../../../components/JobCard';
import { ROLES, TOP_CITIES, listJobs } from '../../../lib/jobs';

export const revalidate = 600;

interface Props {
  params: Promise<{ city: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { city } = await params;
  const cityDef = TOP_CITIES.find((c) => c.slug === city);
  if (!cityDef) return { title: 'Jobs not found' };
  const place = cityDef.slug === 'remote' ? 'Remote (US)' : cityDef.label;
  return {
    title: `${place} jobs posted in the last 7 days — latest openings`,
    description: `The latest ${place} jobs, first posted in the last 7 days on employers' own career boards. Recent openings with verified posted dates — apply directly and be first.`,
    alternates: { canonical: `https://applyfirst.co/cities/${cityDef.slug}` },
  };
}

export default async function CityPage({ params }: Props) {
  const { city } = await params;
  const cityDef = TOP_CITIES.find((c) => c.slug === city);
  if (!cityDef) notFound();
  const place = cityDef.slug === 'remote' ? 'Remote (US)' : cityDef.label;

  let jobs: Awaited<ReturnType<typeof listJobs>>['jobs'] = [];
  let total = 0;
  try {
    const res = await listJobs({ city, days: 7, limit: 100 });
    jobs = res.jobs;
    total = res.total;
  } catch {
    jobs = [];
  }

  return (
    <>
      <div className="page-head">
        <h1>Latest jobs in {place}</h1>
        <p>
          {total} recent opening{total === 1 ? '' : 's'} first posted in the
          last 7 days. Fresh jobs only — verified posted dates, direct Apply
          links to the employer’s own site.
        </p>
        <p className="browse-links">
          {Object.entries(ROLES).slice(0, 12).map(([slug, role]) => (
            <Link key={slug} href={`/roles/${slug}/${cityDef.slug}`}>
              {role.label}
            </Link>
          ))}
        </p>
      </div>
      <div className="landing-list">
        {jobs.length === 0 ? (
          <div className="empty-state">
            <h2>No fresh jobs in {place} in the last 7 days</h2>
            <p>
              Nothing new in this window yet. We check employer boards
              throughout the day — check back soon, or{' '}
              <Link href="/">browse all US jobs</Link>.
            </p>
          </div>
        ) : (
          jobs.map((job) => <JobCard key={job.id} job={job} back={`/cities/${cityDef.slug}`} />)
        )}
      </div>
    </>
  );
}

export async function generateStaticParams() {
  return TOP_CITIES.map((c) => ({ city: c.slug }));
}
