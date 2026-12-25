import type { MetadataRoute } from 'next';
import { ROLES, TOP_CITIES, US_STATES, listCompanies, listJobs, listStateCounts } from '../lib/jobs';

const BASE = 'https://applyfirst.co';

/**
 * Sitemap generated from the live database. Jobs older than the 7-day
 * window are already excluded by listJobs, so expired pages disappear from
 * the sitemap automatically. If the DB is unreachable, the static pages
 * still return — an empty sitemap is better than a failed build.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const entries: MetadataRoute.Sitemap = [
    { url: `${BASE}/`, lastModified: new Date(), changeFrequency: 'hourly', priority: 1 },
    { url: `${BASE}/states`, lastModified: new Date(), changeFrequency: 'daily', priority: 0.9 },
    { url: `${BASE}/cities`, lastModified: new Date(), changeFrequency: 'daily', priority: 0.9 },
    { url: `${BASE}/roles`, lastModified: new Date(), changeFrequency: 'daily', priority: 0.9 },
    { url: `${BASE}/companies`, lastModified: new Date(), changeFrequency: 'daily', priority: 0.9 },
  ];

  try {
    const [{ jobs }, companies, stateCounts] = await Promise.all([
      listJobs({ days: 7, limit: 5000 }),
      listCompanies(),
      listStateCounts(),
    ]);

    for (const job of jobs) {
      entries.push({
        url: `${BASE}/jobs/${job.slug}`,
        lastModified: new Date(job.first_posted_at),
        changeFrequency: 'daily',
        priority: 0.8,
      });
    }
    for (const company of companies) {
      entries.push({
        url: `${BASE}/companies/${company.slug}`,
        lastModified: new Date(),
        changeFrequency: 'daily',
        priority: 0.7,
      });
    }
    for (const st of US_STATES) {
      entries.push({
        url: `${BASE}/states/${st.slug}`,
        lastModified: new Date(),
        changeFrequency: 'daily',
        priority: stateCounts.get(st.name) ? 0.7 : 0.4,
      });
    }
    for (const city of TOP_CITIES) {
      entries.push({
        url: `${BASE}/cities/${city.slug}`,
        lastModified: new Date(),
        changeFrequency: 'daily',
        priority: 0.7,
      });
    }
    for (const role of Object.keys(ROLES)) {
      entries.push({
        url: `${BASE}/roles/${role}`,
        lastModified: new Date(),
        changeFrequency: 'daily',
        priority: 0.7,
      });
      for (const city of TOP_CITIES) {
        entries.push({
          url: `${BASE}/roles/${role}/${city.slug}`,
          lastModified: new Date(),
          changeFrequency: 'daily',
          priority: 0.6,
        });
      }
    }
  } catch {
    // DB unreachable: return the static entries only.
  }

  return entries;
}
