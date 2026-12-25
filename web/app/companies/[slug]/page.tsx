import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import JobCard from '../../../components/JobCard';
import { listCompanies, listJobs } from '../../../lib/jobs';
import { slugify } from '../../../lib/format';

export const revalidate = 600;

interface Props {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  let companies: Awaited<ReturnType<typeof listCompanies>> = [];
  try {
    companies = await listCompanies();
  } catch {
    companies = [];
  }
  const company = companies.find((c) => c.slug === slug);
  if (!company) return { title: 'Company not found' };
  return {
    title: `${company.company} jobs posted in the last 7 days — latest openings`,
    description: `${company.count} open role${company.count === 1 ? '' : 's'} at ${company.company}, all first posted in the last 7 days. Apply directly on the employer's site.`,
  };
}

export default async function CompanyPage({ params }: Props) {
  const { slug } = await params;
  let companies: Awaited<ReturnType<typeof listCompanies>> = [];
  try {
    companies = await listCompanies();
  } catch {
    companies = [];
  }
  const company = companies.find((c) => c.slug === slug);
  if (!company) notFound();

  let jobs: Awaited<ReturnType<typeof listJobs>>['jobs'] = [];
  try {
    jobs = (await listJobs({ company: company.company, days: 7, limit: 100 })).jobs;
  } catch {
    jobs = [];
  }

  return (
    <>
      <div className="page-head">
        <h1>Latest {company.company} jobs</h1>
        <p>
          {jobs.length} role{jobs.length === 1 ? '' : 's'} first posted in the
          last 7 days. Every Apply link goes to the exact job page on{' '}
          {company.company}’s own career site.
        </p>
      </div>
      <div className="landing-list">
        {jobs.length === 0 ? (
          <div className="empty-state">
            <h2>No fresh jobs at {company.company} right now</h2>
            <p>Nothing posted in the last 7 days. Check back soon — the crawler runs every 2 hours.</p>
          </div>
        ) : (
          jobs.map((job) => <JobCard key={job.id} job={job} back="/" />)
        )}
      </div>
    </>
  );
}

/** Pre-render the company pages that currently have jobs. */
export async function generateStaticParams() {
  try {
    const companies = await listCompanies();
    return companies.map((c) => ({ slug: slugify(c.company) }));
  } catch {
    return [];
  }
}
