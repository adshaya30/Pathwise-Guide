import { API_BASE_URL } from '@/lib/apiConfig';
import { sessionFetch } from './authApiService';

export type Portal = 'BEFORE' | 'AFTER';
export type Audience = Portal | 'ALL';
export const destinations = {
  NONE: 'No link', DASHBOARD: 'Dashboard', SAVED: 'Saved courses',
  RESULTS: 'My A/L results', ELIGIBILITY: 'Check eligibility', CUTOFFS: 'Z-score info',
  COURSES: 'Courses', INTEREST: 'Interests',
};
export type Destination = keyof typeof destinations;
export const routes: Record<Portal, Partial<Record<Destination, string>>> = {
  BEFORE: { DASHBOARD: '/before-al/dashboard', SAVED: '/before-al/saved-courses',
    COURSES: '/before-al/course', INTEREST: '/before-al/interest' },
  AFTER: { DASHBOARD: '/after-al/dashboard', SAVED: '/after-al/saved',
    RESULTS: '/after-al/results', ELIGIBILITY: '/after-al/eligibility', CUTOFFS: '/after-al/zscore' },
};

export interface Published {
  id: string; title: string; body: string; published_at: string;
}
export interface Notice extends Published {
  destination: Destination; read_at: string | null;
  title_ta?: string; body_ta?: string; title_si?: string; body_si?: string;
}

export async function announcementRequest<T>(path: string, method = 'GET', body?: unknown): Promise<T> {
  const response = await sessionFetch(API_BASE_URL + path, {
    method, cache: 'no-store',
    ...(body ? { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {}),
  });
  if (!response.ok) throw new Error('Announcement request failed');
  if (method === 'GET') return response.status === 204 ? [] as T : response.json();
  return undefined as T;
}
