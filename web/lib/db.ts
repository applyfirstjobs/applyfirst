/**
 * Server-only Postgres access for the website.
 * The web app reads the same `jobs` table the crawler writes. It never
 * writes. If DATABASE_URL is missing or the DB is unreachable, queries
 * throw — callers catch that and render an honest empty state.
 */

import { Pool } from 'pg';

declare global {
  // eslint-disable-next-line no-var
  var __applyfirstPool: Pool | undefined;
}

function getPool(): Pool {
  if (!globalThis.__applyfirstPool) {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) {
      throw new Error('DATABASE_URL is not set');
    }
    globalThis.__applyfirstPool = new Pool({ connectionString, max: 5 });
  }
  return globalThis.__applyfirstPool;
}

export async function query<T>(text: string, params: unknown[] = []): Promise<T[]> {
  const pool = getPool();
  const res = await pool.query(text, params as never[]);
  return res.rows as T[];
}
