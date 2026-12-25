/**
 * Company logo tile. Real logo files aren't in our data yet (ATS feeds don't
 * provide them), so this renders a clean letter tile in a deterministic
 * brand-ish color per company — consistent, always correct, never a wrong
 * company's logo. Swap in real logos once we have a verified domain map.
 */
const PALETTE = [
  '#0f766e', '#1d4ed8', '#b45309', '#be185d', '#6d28d9',
  '#0369a1', '#15803d', '#c2410c', '#0e7490', '#a21caf',
  '#b91c1c', '#4d7c0f',
];

export default function CompanyLogo({
  company,
  size = 44,
}: {
  company: string;
  size?: number;
}) {
  const clean = company.replace(/[^A-Za-z0-9 ]/g, '').trim();
  const words = clean.split(/\s+/).filter(Boolean);
  const initials = (words[0]?.[0] ?? '?') + (words.length > 1 ? words[1][0] : '');
  let hash = 0;
  for (const ch of company) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  const bg = PALETTE[hash % PALETTE.length];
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
