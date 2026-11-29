'use client';

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  useEffect,
  type FC,
  type ReactNode,
} from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { savedCoursesApiService, type SavedCourse } from '@/services/savedCoursesApiService';
import { authApiService } from '@/services/authApiService';
import { studentQueryKeys } from '@/lib/queryKeys';

const LOCAL_STORAGE_KEY = 'pathwise_saved_courses';

interface SavedCoursesContextValue {
  savedCodes: string[];
  savedCourses: SavedCourse[];
  savedCount: number;
  isLoading: boolean;
  error: string | null;
  isSaved: (uniCode: string) => boolean;
  toggle: (uniCode: string) => Promise<void>;
  refresh: () => Promise<void>;
}

const SavedCoursesContext = createContext<SavedCoursesContextValue | null>(null);

const defaultContextValue: SavedCoursesContextValue = {
  savedCodes: [],
  savedCourses: [],
  savedCount: 0,
  isLoading: false,
  error: null,
  isSaved: () => false,
  toggle: async () => {},
  refresh: async () => {},
};

const loadLocal = (): string[] => {
  try {
    const raw = (typeof window !== "undefined" ? localStorage.getItem(LOCAL_STORAGE_KEY) : null);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as string[];
    return Array.isArray(parsed) ? parsed.filter((code) => typeof code === 'string') : [];
  } catch {
    return [];
  }
};

const saveLocal = (codes: string[]) => {
  try {
    (typeof window !== "undefined" && localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(codes)));
  } catch {
    // ignore quota / privacy-mode failures
  }
};

const isLoggedIn = (): boolean => Boolean(authApiService.getAccessToken());

export const SavedCoursesProvider: FC<{ children: ReactNode }> = ({ children }) => {
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  if (!isMounted) {
    return (
      <SavedCoursesContext.Provider value={defaultContextValue}>
        {children}
      </SavedCoursesContext.Provider>
    );
  }

  return <SavedCoursesProviderInner>{children}</SavedCoursesProviderInner>;
};

const SavedCoursesProviderInner: FC<{ children: ReactNode }> = ({ children }) => {
  const queryClient = useQueryClient();

  const savedCoursesQuery = useQuery<string[]>({
    queryKey: studentQueryKeys.savedCourses(),
    queryFn: async (): Promise<string[]> => {
      const localCodes = loadLocal();
      if (isLoggedIn() && localCodes.length > 0) {
        try {
          await savedCoursesApiService.mergeAnonymousToUser();
        } catch {
          // merge is best-effort; continue to server fetch
        }
      }

      const serverCourses = await savedCoursesApiService.getSavedCourses();
      const serverCodes = serverCourses.map((c) => c.uniCode);
      const merged = mergeUnique(serverCodes, localCodes);
      saveLocal(merged);
      return merged;
    },
    initialData: loadLocal,
    initialDataUpdatedAt: 0,
    staleTime: 5 * 60 * 1000,
    gcTime: 30 * 60 * 1000,
  });

  const savedCodes = savedCoursesQuery.data ?? [];
  const isLoading = savedCoursesQuery.isPending && !savedCoursesQuery.data;
  const error = savedCoursesQuery.error instanceof Error ? savedCoursesQuery.error.message : null;

  const refresh = useCallback(async () => {
    await savedCoursesQuery.refetch();
  }, [savedCoursesQuery]);

  const isSaved = useCallback(
    (uniCode: string) => {
      if (!uniCode) return false;
      const cleanCode = uniCode.trim();
      return (
        savedCodes.includes(cleanCode) ||
        savedCodes.some(
          (code) =>
            (code.length >= 3 && cleanCode.startsWith(code)) ||
            (cleanCode.length >= 3 && code.startsWith(cleanCode))
        )
      );
    },
    [savedCodes]
  );

  const toggle = useCallback(
    async (uniCode: string) => {
      if (!uniCode) return;
      const cleanCode = uniCode.trim();
      const matchingCodes = savedCodes.filter(
        (code) =>
          code === cleanCode ||
          (code.length >= 3 && cleanCode.startsWith(code)) ||
          (cleanCode.length >= 3 && code.startsWith(cleanCode))
      );
      const wasSaved = matchingCodes.length > 0;
      const next = wasSaved
        ? savedCodes.filter((code) => !matchingCodes.includes(code))
        : [...savedCodes, cleanCode];

      // Optimistic update in cache and persistent local storage
      queryClient.setQueryData<string[]>(studentQueryKeys.savedCourses(), next);
      saveLocal(next);

      try {
        if (wasSaved) {
          await Promise.all(
            matchingCodes.map((code) =>
              savedCoursesApiService.removeSavedCourse(code).catch(() => {})
            )
          );
        } else {
          await savedCoursesApiService.addSavedCourse(cleanCode);
        }
      } catch (toggleError) {
        console.error('Failed to toggle saved course:', toggleError);
        // Sync with server if mutation fails
        void queryClient.invalidateQueries({ queryKey: studentQueryKeys.savedCourses() });
      }
    },
    [savedCodes, queryClient]
  );

  const value = useMemo(
    () => ({
      savedCodes,
      savedCourses: savedCodes.map((uniCode) => ({
        uniCode,
        savedAt: new Date().toISOString(),
      })),
      savedCount: savedCodes.length,
      isLoading,
      error,
      isSaved,
      toggle,
      refresh,
    }),
    [savedCodes, isLoading, error, isSaved, toggle, refresh]
  );

  return <SavedCoursesContext.Provider value={value}>{children}</SavedCoursesContext.Provider>;
};

function mergeUnique(left: string[], right: string[]): string[] {
  const result = [...left];
  const seen = new Set<string>(result);
  for (const code of right) {
    if (!seen.has(code)) {
      result.push(code);
      seen.add(code);
    }
  }
  return result;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useSavedCourses(): SavedCoursesContextValue {
  const context = useContext(SavedCoursesContext);
  if (!context) {
    throw new Error('useSavedCourses must be used within a SavedCoursesProvider');
  }
  return context;
}
