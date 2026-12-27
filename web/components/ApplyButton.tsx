'use client';

import { track } from '@vercel/analytics';

export default function ApplyButton({
  href,
  company,
  position,
}: {
  href: string;
  company: string;
  position: 'top' | 'bottom';
}) {
  return (
    <a
      className="apply-btn"
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      onClick={() => track('apply_click', { company, position })}
    >
      Apply on {company}’s site →
    </a>
  );
}
