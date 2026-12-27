'use client';

export default function ApplyButton({
  href,
  company,
  position,
  jobSlug,
}: {
  href: string;
  company: string;
  position: 'top' | 'bottom';
  jobSlug: string;
}) {
  const onClick = () => {
    try {
      const payload = JSON.stringify({ company, position, jobSlug });
      if (navigator.sendBeacon) {
        navigator.sendBeacon(
          '/api/apply-click',
          new Blob([payload], { type: 'application/json' }),
        );
      } else {
        fetch('/api/apply-click', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: payload,
          keepalive: true,
        }).catch(() => {});
      }
    } catch {
      // Tracking must never block applying.
    }
  };

  return (
    <a
      className="apply-btn"
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      onClick={onClick}
    >
      Apply on {company}’s site →
    </a>
  );
}
