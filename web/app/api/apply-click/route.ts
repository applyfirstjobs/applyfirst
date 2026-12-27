import { NextResponse } from 'next/server';
import { query } from '../../../lib/db';

/**
 * Free Apply-click counter (Vercel custom events need a Pro plan).
 * The Apply button beacons here; we log company/position/job to Neon.
 * No personal data: no IP, no user agent, no cookies.
 */
export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({}));
    const company = String(body.company ?? '').slice(0, 120);
    const position = body.position === 'bottom' ? 'bottom' : 'top';
    const jobSlug = String(body.jobSlug ?? '').slice(0, 200);
    if (!company) return NextResponse.json({ ok: false }, { status: 400 });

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
      'INSERT INTO apply_clicks (company, position, job_slug) VALUES ($1, $2, $3)',
      [company, position, jobSlug],
    );
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
