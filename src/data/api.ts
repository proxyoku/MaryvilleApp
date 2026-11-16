import { config } from '@/config';
import type { DataSource } from './types';

/**
 * Talks to the Saints API: a small Maryville-run backend that holds the keys for
 * Canvas, the card system, the schedule system, etc. The phone only ever sends
 * the student's login token; the backend checks it and returns just that
 * student's data. This keeps university secrets off students' phones.
 *
 * Endpoints the backend needs to provide (all GET, all return JSON matching ./types):
 *   /me/assignments  /me/grades  /me/schedule  /me/balances  /me/notices
 *   /dining  /parking  /events
 */
export function apiSource(getToken: () => Promise<string | null>): DataSource {
  async function get<T>(path: string): Promise<T> {
    const token = await getToken();
    const res = await fetch(`${config.apiUrl}${path}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    if (!res.ok) throw new Error(`Couldn't load ${path} (error ${res.status}).`);
    return (await res.json()) as T;
  }

  return {
    assignments: () => get('/me/assignments'),
    grades: () => get('/me/grades'),
    schedule: () => get('/me/schedule'),
    balances: () => get('/me/balances'),
    notices: () => get('/me/notices'),
    dining: () => get('/dining'),
    parking: () => get('/parking'),
    events: () => get('/events'),
  };
}
