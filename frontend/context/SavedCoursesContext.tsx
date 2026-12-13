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
import { useAuth } from '@/context/AuthContext';
import { studentQueryKeys } from '@/lib/queryKeys';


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
  const { user } = useAuth();
  const key = useMemo(() => [...studentQueryKeys.savedCourses(), user?.id ?? 'signed-out'], [user?.id]);

  const savedCoursesQuery = useQuery<string[]>({
    queryKey: key,
    enabled: Boolean(user),
    queryFn: async () => (await savedCoursesApiService.getSavedCourses()).map(c => c.uniCode),
    staleTime: 5 * 60 * 1000,
    gcTime: 30 * 60 * 1000,
  });

  const savedCodes = user ? savedCoursesQuery.data ?? [] : [];
  const isLoading = savedCoursesQuery.isPending && !savedCoursesQuery.data;
  const error = savedCoursesQuery.error instanceof Error ? savedCoursesQuery.error.message : null;

  const refresh = useCallback(async () => {
    if (user) await savedCoursesQuery.refetch();
  }, [savedCoursesQuery, user]);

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
      if (!user) throw new Error('Please sign in to save courses');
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

      // Optimistic update in account-scoped cache
      queryClient.setQueryData<string[]>(key, next);

      try {
        if (wasSaved) {
          await Promise.all(
            matchingCodes.map((code) =>
              savedCoursesApiService.removeSavedCourse(code)
            )
          );
        } else {
          await savedCoursesApiService.addSavedCourse(cleanCode);
        }
      } catch (toggleError) {
        console.error('Failed to toggle saved course:', toggleError);
        // Sync with server if mutation fails
        queryClient.setQueryData(key, savedCodes);
        void queryClient.invalidateQueries({ queryKey: key });
        throw toggleError;
      }
    },
    [savedCodes, queryClient, key, user]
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

// eslint-disable-next-line react-refresh/only-export-components
export function useSavedCourses(): SavedCoursesContextValue {
  const context = useContext(SavedCoursesContext);
  if (!context) {
    throw new Error('useSavedCourses must be used within a SavedCoursesProvider');
  }
  return context;
}
