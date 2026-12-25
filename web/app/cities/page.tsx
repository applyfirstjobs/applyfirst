import type { Metadata } from 'next';
import Link from 'next/link';
import { TOP_CITIES } from '../../lib/jobs';

export const metadata: Metadata = {
  title: 'Latest jobs by city — posted in the last 7 days',
  description:
    'Browse the latest jobs by city across the US, first posted in the last 7 days on employers’ own career boards, with verified posted dates.',
  alternates: { canonical: 'https://applyfirst.co/cities' },
};

export default function CitiesPage() {
  return (
    <>
      <div className="page-head">
        <h1>Latest jobs by city</h1>
        <p>Recent openings first posted in the last 7 days, city by city.</p>
      </div>
      <div className="landing-list">
        <ul className="browse-grid">
          {TOP_CITIES.map((c) => (
            <li key={c.slug}>
              <Link href={`/cities/${c.slug}`}>
                {c.slug === 'remote' ? 'Remote (US)' : c.label} jobs
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
