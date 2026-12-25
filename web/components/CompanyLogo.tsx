'use client';

import { useState } from 'react';

/**
 * Company logo: the company's real favicon/logo from its own domain
 * (Google favicon service), falling back to a letter tile if the domain
 * has no icon. Domain defaults to {companyslug}.com with verified
 * overrides for companies whose domain differs.
 */
const DOMAIN_OVERRIDES: Record<string, string> = {
  "Macy's": 'macys.com',
  "Bloomingdale's": 'bloomingdales.com',
  'Adventist Health': 'adventisthealth.org',
  'One Medical': 'onemedical.com',
  Oscar: 'hioscar.com',
  "Harry's": 'harrys.com',
  'Avery Dennison': 'averydennison.com',
  'General Motors': 'gm.com',
  'Procter & Gamble': 'pg.com',
  'AT&T': 'att.com',
  'T-Mobile': 't-mobile.com',
  'Capital One': 'capitalone.com',
  'American Express': 'americanexpress.com',
  'Bank of America': 'bankofamerica.com',
  'Wells Fargo': 'wellsfargo.com',
  'JPMorgan Chase': 'jpmorganchase.com',
  'Goldman Sachs': 'goldmansachs.com',
  'Morgan Stanley': 'morganstanley.com',
  'United Airlines': 'united.com',
  'Delta Air Lines': 'delta.com',
  'American Airlines': 'aa.com',
  'Southwest Airlines': 'southwest.com',
  'Home Depot': 'homedepot.com',
  "Lowe's": 'lowes.com',
  'Best Buy': 'bestbuy.com',
  'Dollar General': 'dollargeneral.com',
  'Dollar Tree': 'dollartree.com',
  'Whole Foods Market': 'wholefoodsmarket.com',
  'Trader Joe\'s': 'traderjoes.com',
};

const PALETTE = [
  '#0f766e', '#1d4ed8', '#b45309', '#be185d', '#6d28d9',
  '#0369a1', '#15803d', '#c2410c', '#0e7490', '#a21caf',
  '#b91c1c', '#4d7c0f',
];

function domainFor(company: string): string {
  if (DOMAIN_OVERRIDES[company]) return DOMAIN_OVERRIDES[company];
  const slug = company.toLowerCase().replace(/[^a-z0-9]/g, '');
  return `${slug}.com`;
}

export default function CompanyLogo({
  company,
  size = 44,
}: {
  company: string;
  size?: number;
}) {
  const [failed, setFailed] = useState(false);
  const clean = company.replace(/[^A-Za-z0-9 ]/g, '').trim();
  const words = clean.split(/\s+/).filter(Boolean);
  const initials = (words[0]?.[0] ?? '?') + (words.length > 1 ? words[1][0] : '');
  let hash = 0;
  for (const ch of company) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  const bg = PALETTE[hash % PALETTE.length];

  if (!failed) {
    return (
      <span
        className="company-logo company-logo-img"
        style={{ width: size, height: size }}
        title={company}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={`https://www.google.com/s2/favicons?domain=${domainFor(company)}&sz=128`}
          alt={`${company} logo`}
          width={size}
          height={size}
          loading="lazy"
          onError={() => setFailed(true)}
        />
      </span>
    );
  }
  return (
    <span
      className="company-logo"
      style={{
        width: size,
        height: size,
        background: bg,
        fontSize: Math.round(size * 0.38),
      }}
      aria-hidden="true"
    >
      {initials.toUpperCase()}
    </span>
  );
}
