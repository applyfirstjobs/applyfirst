/**
 * ApplyFirst crawler — entry point.
 *
 *   npm run crawl        (builds, then runs once)
 *   node dist/index.js   (runs once)
 *
 * Intended schedule: every 2 hours (see .github/workflows/crawl.yml).
 * Prints a JSON summary to stdout and exits non-zero only on a fatal error
 * (e.g. no database). Individual source failures are reported in the
 * summary, never fatal — one broken board must not stop the other 90.
 */

import { config } from './config.js';
import { runCrawl } from './crawl.js';
import { ensureSchema, pool, upsertSources } from './db.js';
import { SOURCES } from './sources.js';

async function main(): Promise<void> {
  console.log(
    `ApplyFirst crawl starting — scope=${config.locationScope}, window=${config.windowDays}d, sources=${SOURCES.filter((s) => s.enabled).length}`,
  );

  await ensureSchema();
  await upsertSources(SOURCES);

  const summary = await runCrawl();

  console.log(JSON.stringify(summary, null, 2));

  const failed = summary.perSource.filter((r) => r.error);
  if (failed.length > 0) {
    console.error(`\n${failed.length} source(s) failed:`);
    for (const f of failed) {
      console.error(`  - ${f.source.id}: ${f.error}`);
    }
  }

  await pool.end();
}

main().catch(async (err) => {
  console.error('Fatal crawl error:', err);
  try {
    await pool.end();
  } catch {
    // ignore shutdown errors
  }
  process.exit(1);
});
