import type { Metadata } from 'next';
import Link from 'next/link';
import { Analytics } from '@vercel/analytics/next';
import './globals.css';

export const metadata: Metadata = {
  metadataBase: new URL('https://applyfirst.co'),
  title: {
    default: 'ApplyFirst — Jobs posted in the last 7 days',
    template: '%s | ApplyFirst',
  },
  description:
    'Only jobs first posted in the last 7 days, from employers’ own career boards, with verified posted dates and direct Apply links. Be first to apply.',
  openGraph: {
    type: 'website',
    siteName: 'ApplyFirst',
    title: 'ApplyFirst — Jobs posted in the last 7 days',
    description:
      'Only jobs first posted in the last 7 days, from employers’ own career boards. Be first to apply.',
  },
  robots: { index: true, follow: true },
  // Set NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION in Vercel to the token from
  // Google Search Console (HTML tag method) to verify ownership.
  verification: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION
    ? { google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION }
    : undefined,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <header className="site-header">
          <div className="header-inner">
            <Link href="/" className="brand">
              Apply<span>First</span>
            </Link>
            <p className="tagline">Only jobs posted in the last 7 days. Be first to apply.</p>
            <nav className="header-nav">
              <Link href="/?scope=bay-area">Bay Area</Link>
              <Link href="/states">By state</Link>
              <Link href="/cities">By city</Link>
              <Link href="/roles">By role</Link>
              <Link href="/companies">Companies</Link>
              <Link href="/">All US</Link>
            </nav>
          </div>
        </header>
        <main>{children}</main>
        <footer className="site-footer">
          <p>
            Every job is first posted within the last 7 days on the employer’s own
            career board, with a verified posted date and a direct Apply link.
            Jobs older than 2 days are removed automatically. No aggregators,
            no stale listings.
          </p>
          <p className="footer-links">
            <Link href="/states/california">California jobs</Link>
            <Link href="/states/texas">Texas jobs</Link>
            <Link href="/states/new-york">New York jobs</Link>
            <Link href="/states/washington">Washington jobs</Link>
            <Link href="/states/florida">Florida jobs</Link>
            <Link href="/states">All states</Link>
          </p>
          <p className="footer-small">ApplyFirst · applyfirst.co</p>
        </footer>
        <Analytics />
      </body>
    </html>
  );
}
