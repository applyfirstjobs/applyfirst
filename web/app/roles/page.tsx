import type { Metadata } from 'next';
import Link from 'next/link';
import { ROLES } from '../../lib/jobs';

export const metadata: Metadata = {
  title: 'Latest jobs by role and occupation — posted in the last 7 days',
  description:
    'Browse the latest jobs by role and occupation across the US, first posted in the last 7 days on employers’ own career boards, with verified posted dates.',
  alternates: { canonical: 'https://applyfirst.co/roles' },
};

export default function RolesPage() {
  return (
    <>
      <div className="page-head">
        <h1>Latest jobs by role</h1>
        <p>Recent openings first posted in the last 7 days, role by role.</p>
      </div>
      <div className="landing-list">
        <ul className="browse-grid">
          {Object.entries(ROLES).map(([slug, role]) => (
            <li key={slug}>
              <Link href={`/roles/${slug}`}>{role.label} jobs</Link>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
