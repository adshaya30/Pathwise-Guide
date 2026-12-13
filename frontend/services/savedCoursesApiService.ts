import { authApiService } from './authApiService';

import { API_BASE_URL } from '@/lib/apiConfig';
const REQUEST_TIMEOUT_MS = 10000;

export interface SavedCourse {
  uniCode: string;
  savedAt: string;
}

const getHeaders = () => ({ 'Content-Type': 'application/json' });

const fetchWithTimeout = (url: string, options: RequestInit = {}, timeoutMs = REQUEST_TIMEOUT_MS): Promise<Response> => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  return authApiService.authenticatedFetch(url, { ...options, signal: controller.signal }).finally(() => clearTimeout(timer));
};

export const savedCoursesApiService = {
  async getSavedCourses(): Promise<SavedCourse[]> {
    const response = await fetchWithTimeout(
      `${API_BASE_URL}/saved-courses`,
      { method: 'GET', headers: getHeaders() }
    );

    if (!response.ok) {
      throw new Error(`Failed to load saved courses (${response.status})`);
    }

    return (await response.json()) as SavedCourse[];
  },

  async addSavedCourse(uniCode: string): Promise<SavedCourse> {
    const response = await fetchWithTimeout(`${API_BASE_URL}/saved-courses`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ uniCode }),
    });

    if (!response.ok) {
      const err = await response.json().catch(() => null);
      throw new Error(err?.message || `Failed to save course (${response.status})`);
    }

    return (await response.json()) as SavedCourse;
  },

  async removeSavedCourse(uniCode: string): Promise<void> {
    const response = await fetchWithTimeout(
      `${API_BASE_URL}/saved-courses/${encodeURIComponent(uniCode)}`,
      { method: 'DELETE', headers: getHeaders() }
    );

    if (!response.ok) {
      const err = await response.json().catch(() => null);
      throw new Error(err?.message || `Failed to remove saved course (${response.status})`);
    }
  }
};