import Link from 'next/link';
import JobCard from '../components/JobCard';
import JobDetail from '../components/JobDetail';
import { getCounts, getJobBySlug, listJobs } from '../lib/jobs';

export const revalidate = 600; // Re-check the DB at most every 10 minutes.

interface SearchParams {
  q?: string;
  days?: string;
  scope?: string;
  job?: string;
}

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const params = await searchParams;
  const days = params.days === '1' ? 1 : params.days === '2' ? 2 : 7;
  const scope = params.scope === 'bay-area' ? 'bay-area' : 'us';
  const q = params.q?.trim() || undefined;

  // If the database is unreachable, render an honest empty state — never fake jobs.
  let jobs: Awaited<ReturnType<typeof listJobs>>['jobs'] = [];
  let total = 0;
  let counts = { d1: 0, d2: 0, d7: 0 };
  let dbOk = true;
  try {
    const [listed, c] = await Promise.all([
      listJobs({ days, q, scope, limit: 100 }),
      getCounts(),
    ]);
    jobs = listed.jobs;
    total = listed.total;
    counts = c;
  } catch {
    dbOk = false;
  }

  const preserve = `?days=${days}${scope === 'bay-area' ? '&scope=bay-area' : ''}${q ? `&q=${encodeURIComponent(q)}` : ''}`;

  // Two-pane: selected job shown in the right pane (desktop) / on top (mobile).
  let selected = null;
  if (params.job) {
    try {
      selected = await getJobBySlug(params.job);
    } catch {
      selected = null;
    }
  }
  if (!selected && jobs.length > 0) selected = jobs[0];

  return (
    <>
      <form className="toolbar" method="get" action="/">
        <div className="search-row">
          <input
            type="search"
            name="q"
            defaultValue={q ?? ''}
            placeholder="Search title, company, or location…"
            aria-label="Search jobs"
          />
          <input type="hidden" name="days" value={days} />
          <input type="hidden" name="scope" value={scope} />
          <button type="submit">Search</button>
        </div>
        <div className="pills">
          <Link
            href={`/?days=1${scope === 'bay-area' ? '&scope=bay-area' : ''}${q ? `&q=${encodeURIComponent(q)}` : ''}`}
            className={`pill${days === 1 ? ' active' : ''}`}
          >
            Last 24 hours <span className="pill-count">({counts.d1})</span>
          </Link>
          <Link
            href={`/?days=2${scope === 'bay-area' ? '&scope=bay-area' : ''}${q ? `&q=${encodeURIComponent(q)}` : ''}`}
            className={`pill${days === 2 ? ' active' : ''}`}
          >
            Last 2 days <span className="pill-count">({counts.d2})</span>
          </Link>
          <Link
            href={`/?days=7${scope === 'bay-area' ? '&scope=bay-area' : ''}${q ? `&q=${encodeURIComponent(q)}` : ''}`}
            className={`pill${days === 7 ? ' active' : ''}`}
          >
            Last 7 days <span className="pill-count">({counts.d7})</span>
          </Link>
          <Link
            href={`/?days=${days}${q ? `&q=${encodeURIComponent(q)}` : ''}`}
            className={`pill${scope === 'us' ? ' active' : ''}`}
          >
            All US
          </Link>
          <Link
            href={`/?days=${days}&scope=bay-area${q ? `&q=${encodeURIComponent(q)}` : ''}`}
            className={`pill${scope === 'bay-area' ? ' active' : ''}`}
          >
            Bay Area only
          </Link>
        </div>
        <p className="toolbar-meta">
          {dbOk
            ? `${total} job${total === 1 ? '' : 's'} posted in the last ${days === 1 ? '24 hours' : `${days} days`}${scope === 'bay-area' ? ' in the Bay Area' : ' across the US'}${q ? ` matching “${q}”` : ''}.`
            : 'Job data is temporarily unavailable — please check back shortly.'}
        </p>
      </form>

      {!dbOk || jobs.length === 0 ? (
        <div className="empty-state">
          <h2>No jobs posted in the last {days === 1 ? '24 hours' : `${days} days`} right now</h2>
          <p>
            {dbOk
              ? 'Nothing new in this window yet. We check employer boards throughout the day — check back soon, or widen the window.'
              : 'We could not reach the jobs database. This is a data problem on our side, not an empty market.'}
          </p>
        </div>
      ) : (
        <div className="two-pane">
          <div className="job-list">
            {jobs.map((job) => (
              <JobCard
                key={job.id}
                job={job}
                href={`/${preserve}&job=${job.slug}`}
                selected={selected?.id === job.id}
              />
            ))}
          </div>
          <div className={`detail-column${params.job ? ' has-selection' : ''}`}>
            {selected ? (
              <>
                <JobDetail job={selected} />
                <p className="browse-links">
                  <Link href={`/jobs/${selected.slug}`}>Open full job page →</Link>
                </p>
              </>
            ) : (
              <p className="detail-empty">Select a job to see details.</p>
            )}
          </div>
        </div>
      )}
    </>
  );
}
