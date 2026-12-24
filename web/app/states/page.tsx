import type { Metadata } from 'next';
import Link from 'next/link';
import { US_STATES, listStateCounts } from '../../lib/jobs';

export const revalidate = 600;

export const metadata: Metadata = {
  title: 'Jobs by state posted in the last 2 days',
  description:
    'Browse jobs first posted in the last 2 days in every US state, from employers’ own career boards, with verified posted dates and direct Apply links.',
  alternates: { canonical: 'https://applyfirst.co/states' },
};

export default async function StatesPage() {
  let counts = new Map<string, number>();
  try {
    counts = await listStateCounts();
  } catch {
    counts = new Map();
  }
  return (
    <>
      <div className="page-head">
        <h1>Jobs by state</h1>
        <p>
          Every state, only jobs first posted in the last 2 days. Verified
          posted dates, direct Apply links to the employer’s own site.
        </p>
      </div>
      <div className="landing-list">
        <ul className="browse-grid">
          {US_STATES.map((st) => (
            <li key={st.slug}>
              <Link href={`/states/${st.slug}`}>
                {st.name}
                {counts.get(st.name) ? ` (${counts.get(st.name)})` : ''}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
