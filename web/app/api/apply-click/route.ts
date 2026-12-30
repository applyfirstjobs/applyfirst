import { NextResponse } from 'next/server';
import { query } from '../../../lib/db';

/**
 * Free Apply-click counter (Vercel custom events need a Pro plan).
 * The Apply button beacons here; we log company/position/job plus
 * approximate city/region/country (from Vercel geo headers) to Neon.
 * No IP address, no user agent, no cookies are stored.
 */
/** Aggregate counts only (no personal data) for the weekly traffic report. */
export async function GET() {
  try {
    const totals = await query<{ window: string; clicks: string }>(
      `SELECT 'last7d' AS window, COUNT(*)::text AS clicks FROM apply_clicks
        WHERE clicked_at >= now() - interval '7 days' AND company <> '__test__'
       UNION ALL
       SELECT 'prior7d', COUNT(*)::text FROM apply_clicks
        WHERE clicked_at >= now() - interval '14 days'
          AND clicked_at < now() - interval '7 days' AND company <> '__test__'
       UNION ALL
       SELECT 'all', COUNT(*)::text FROM apply_clicks WHERE company <> '__test__'`,
    );
    const byCompany = await query<{ company: string; clicks: string }>(
      `SELECT company, COUNT(*)::text AS clicks FROM apply_clicks
        WHERE clicked_at >= now() - interval '7 days' AND company <> '__test__'
        GROUP BY company ORDER BY COUNT(*) DESC LIMIT 10`,
    );
    const byPosition = await query<{ position: string; clicks: string }>(
      `SELECT position, COUNT(*)::text AS clicks FROM apply_clicks
        WHERE clicked_at >= now() - interval '7 days' AND company <> '__test__'
        GROUP BY position`,
    );
    const byLocation = await query<{
      city: string;
      region: string;
      country: string;
      clicks: string;
    }>(
      `SELECT city, region, country, COUNT(*)::text AS clicks FROM apply_clicks
        WHERE clicked_at >= now() - interval '7 days' AND company <> '__test__'
        GROUP BY city, region, country ORDER BY COUNT(*) DESC LIMIT 10`,
    ).catch(() => []);
    return NextResponse.json({ totals, byCompany, byPosition, byLocation });
  } catch {
    return NextResponse.json({
      totals: [],
      byCompany: [],
      byPosition: [],
      byLocation: [],
    });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({}));
    const company = String(body.company ?? '').slice(0, 120);
    const position = body.position === 'bottom' ? 'bottom' : 'top';
    const jobSlug = String(body.jobSlug ?? '').slice(0, 200);
    if (!company) return NextResponse.json({ ok: false }, { status: 400 });

    const city = decodeURIComponent(
      req.headers.get('x-vercel-ip-city') ?? '',
    ).slice(0, 80);
    const region = (req.headers.get('x-vercel-ip-country-region') ?? '').slice(0, 40);
    const country = (req.headers.get('x-vercel-ip-country') ?? '').slice(0, 8);

    await query(
      `CREATE TABLE IF NOT EXISTS apply_clicks (
         id BIGSERIAL PRIMARY KEY,
         company TEXT NOT NULL,
         position TEXT NOT NULL,
         job_slug TEXT NOT NULL DEFAULT '',
         clicked_at TIMESTAMPTZ NOT NULL DEFAULT now()
       )`,
    );
    await query(
      `ALTER TABLE apply_clicks
         ADD COLUMN IF NOT EXISTS city TEXT NOT NULL DEFAULT '',
         ADD COLUMN IF NOT EXISTS region TEXT NOT NULL DEFAULT '',
         ADD COLUMN IF NOT EXISTS country TEXT NOT NULL DEFAULT ''`,
    );
    await query(
      `INSERT INTO apply_clicks (company, position, job_slug, city, region, country)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [company, position, jobSlug, city, region, country],
    );
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
