import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import JobDetail from '../../../components/JobDetail';
import JobCard from '../../../components/JobCard';
import { getJobBySlug, getMoreAtCompany, getSimilarJobs } from '../../../lib/jobs';
import { slugify } from '../../../lib/format';
import { htmlToText } from '../../../lib/format';

export const revalidate = 600;

interface Props {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ back?: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  let job = null;
  try {
    job = await getJobBySlug(slug);
  } catch {
    job = null;
  }
  if (!job) return { title: 'Job not found' };

  const description = htmlToText(job.description_html).slice(0, 155) ||
    `${job.title} at ${job.company}, posted in the last 7 days. Apply directly on the employer's site.`;
  return {
    title: `${job.title} at ${job.company}`,
    description,
    alternates: { canonical: `https://applyfirst.co/jobs/${job.slug}` },
    openGraph: {
      title: `${job.title} at ${job.company}`,
      description,
      type: 'website',
    },
  };
}

export default async function JobPage({ params, searchParams }: Props) {
  const { slug } = await params;
  const { back } = await searchParams;
  // Only accept same-site paths as the return target.
  const backHref =
    back && back.startsWith('/') && !back.startsWith('//') ? back : '/';
  let job = null;
  try {
    job = await getJobBySlug(slug);
  } catch {
    job = null;
  }
  if (!job) notFound();

  // JobPosting structured data. datePosted is emitted ONLY when the posted
  // date is employer-verified. Estimated dates (Workday relative strings)
  // are deliberately left out — feeding Google a first-seen date as a
  // posted date would be misleading structured data.
  const jobPosting: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'JobPosting',
    title: job.title,
    description: htmlToText(job.description_html).slice(0, 5000) || job.title,
    hiringOrganization: { '@type': 'Organization', name: job.company },
    jobLocation: job.city
      ? {
          '@type': 'Place',
          address: {
            '@type': 'PostalAddress',
            addressLocality: job.city,
            addressRegion: job.state ?? undefined,
            addressCountry: 'US',
          },
        }
      : undefined,
    employmentType: job.employment_type ?? 'FULL_TIME',
    url: `https://applyfirst.co/jobs/${job.slug}`,
    validThrough: new Date(
      new Date(job.first_posted_at).getTime() + 7 * 24 * 60 * 60 * 1000,
    ).toISOString(),
  };
  if (!job.first_posted_estimated) {
    jobPosting.datePosted = new Date(job.first_posted_at).toISOString().slice(0, 10);
  }

  let moreAtCompany: Awaited<ReturnType<typeof getMoreAtCompany>> = [];
  let similar: Awaited<ReturnType<typeof getSimilarJobs>> = [];
  try {
    [moreAtCompany, similar] = await Promise.all([
      getMoreAtCompany(job),
      getSimilarJobs(job),
    ]);
  } catch {
    moreAtCompany = [];
    similar = [];
  }

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jobPosting) }}
      />
      <div style={{ maxWidth: 860, margin: '0 auto', padding: '0 20px' }}>
        <Link href={backHref} className="back-btn">
          ← Back to search results
        </Link>
        <JobDetail job={job} />
        {moreAtCompany.length > 0 ? (
          <section className="detail-section">
            <h2 className="detail-section-title">More jobs at {job.company}</h2>
            {moreAtCompany.map((j) => (
              <JobCard key={j.id} job={j} />
            ))}
            <p className="browse-links">
              <Link href={`/companies/${slugify(job.company)}`}>
                View all fresh jobs at {job.company} →
              </Link>
            </p>
          </section>
        ) : null}
        {similar.length > 0 ? (
          <section className="detail-section">
            <h2 className="detail-section-title">Similar fresh jobs</h2>
            {similar.map((j) => (
              <JobCard key={j.id} job={j} />
            ))}
          </section>
        ) : null}
        <Link href={backHref} className="back-btn">
          ← Back to search results
        </Link>
      </div>
    </>
  );
}
