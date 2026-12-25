/**
 * Tech-stack chips: LITERAL term matching only.
 *
 * A chip appears on a job only if the employer literally wrote that term in
 * the job description. No inference, no synonyms, no guessing from the
 * title. Matching is case-insensitive on word boundaries, against the
 * plain-text description.
 */

export const TECH_TERMS = [
  // Languages
  'Python', 'TypeScript', 'JavaScript', 'Go', 'Rust', 'Java', 'Kotlin',
  'Swift', 'C++', 'C#', 'Ruby', 'PHP', 'Scala', 'SQL',
  // Frontend
  'React', 'Next.js', 'Vue', 'Angular', 'Node.js', 'GraphQL', 'REST',
  // Data / ML
  'Machine Learning', 'LLM', 'PyTorch', 'TensorFlow', 'Spark', 'Kafka',
  'Airflow', 'Postgres', 'PostgreSQL', 'MySQL', 'MongoDB', 'Redis',
  'Snowflake', 'dbt',
  // Infra / cloud
  'AWS', 'GCP', 'Azure', 'Kubernetes', 'Docker', 'Terraform', 'CI/CD',
  // Tools / practices
  'Figma', 'Agile', 'Scrum',
];

/** Return the terms literally present in the description, most relevant first. */
// Terms that are also ordinary English words: only count them when written
// with this exact capitalization (e.g. the verb "go" is not the Go language).
const CASE_SENSITIVE = new Set([
  'Go', 'Swift', 'Ruby', 'Scala', 'Spark', 'Agile', 'Scrum', 'REST', 'SQL',
  'AWS', 'GCP', 'LLM', 'CI/CD', 'C++', 'C#',
]);

export function techChips(descriptionHtml: string | null | undefined, max = 12): string[] {
  if (!descriptionHtml) return [];
  const text = descriptionHtml.replace(/<[^>]*>/g, ' ');
  const found: string[] = [];
  for (const term of TECH_TERMS) {
    const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const re = new RegExp(
      `(^|[^A-Za-z0-9+#.])${escaped}([^A-Za-z0-9+#.]|$)`,
      CASE_SENSITIVE.has(term) ? '' : 'i',
    );
    if (re.test(text)) found.push(term);
    if (found.length >= max) break;
  }
  return found;
}
