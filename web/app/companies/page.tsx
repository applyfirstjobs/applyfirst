import type { Metadata } from 'next';
import Link from 'next/link';
import { listCompanies } from '../../lib/jobs';

export const revalidate = 600;

export const metadata: Metadata = {
  title: 'Companies hiring now — jobs posted in the last 7 days',
  description:
    'Companies with fresh openings first posted in the last 7 days on their own career boards. Verified posted dates, direct Apply links.',
  alternates: { canonical: 'https://applyfirst.co/companies' },
};

export default async function CompaniesPage() {
  let companies: Awaited<ReturnType<typeof listCompanies>> = [];
  try {
    companies = await listCompanies();
  } catch {
    companies = [];
  }
  return (
    <>
      <div className="page-head">
        <h1>Companies hiring now</h1>
        <p>
          Every company below posted at least one job in the last 7 days on
          its own career board.
        </p>
      </div>
      <div className="landing-list">
        <ul className="browse-grid">
          {companies.map((c) => (
            <li key={c.slug}>
              <Link href={`/companies/${c.slug}`}>
                {c.company} jobs ({c.count})
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
