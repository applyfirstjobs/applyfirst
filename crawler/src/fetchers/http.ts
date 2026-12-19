/**
 * Shared HTTP helper for platform fetchers.
 * All requests identify as ApplyFirstBot and time out rather than hang a crawl.
 */

import { config } from '../config.js';

export async function fetchJson<T>(
  url: string,
  init: RequestInit = {},
  timeoutMs = 20000,
): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: {
      'User-Agent': config.userAgent,
      Accept: 'application/json',
      ...(init.headers ?? {}),
    },
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} from ${url}`);
  }
  return (await res.json()) as T;
}

/** Fetch a URL as text (used only where an API returns HTML). */
export async function fetchText(url: string, timeoutMs = 20000): Promise<string> {
  const res = await fetch(url, {
    headers: { 'User-Agent': config.userAgent, Accept: 'text/html' },
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} from ${url}`);
  }
  return res.text();
}
