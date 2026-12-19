import type { Metadata } from 'next';
import Link from 'next/link';
import './globals.css';

export const metadata: Metadata = {
  metadataBase: new URL('https://applyfirst.co'),
  title: {
    default: 'ApplyFirst — Jobs posted in the last 2 days',
    template: '%s | ApplyFirst',
  },
  description:
    'Only jobs first posted in the last 2 days, from employers’ own career boards, with verified posted dates and direct Apply links. Be first to apply.',
  openGraph: {
    type: 'website',
    siteName: 'ApplyFirst',
    title: 'ApplyFirst — Jobs posted in the last 2 days',
    description:
      'Only jobs first posted in the last 2 days, from employers’ own career boards. Be first to apply.',
  },
  robots: { index: true, follow: true },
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
            <p className="tagline">Only jobs posted in the last 2 days. Be first to apply.</p>
            <nav className="header-nav">
              <Link href="/?scope=bay-area">Bay Area</Link>
              <Link href="/">All US</Link>
            </nav>
          </div>
        </header>
        <main>{children}</main>
        <footer className="site-footer">
          <p>
            Every job is first posted within the last 2 days on the employer’s own
            career board, with a verified posted date and a direct Apply link.
            Jobs older than 2 days are removed automatically. No aggregators,
            no stale listings.
          </p>
          <p className="footer-small">ApplyFirst · applyfirst.co</p>
        </footer>
      </body>
    </html>
  );
}
