'use client';

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  useRef,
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
    queryFn: async () => {
      const rows = await savedCoursesApiService.getSavedCourses();
      return Array.from(new Set(rows.map(row => row.uniCode.trim()).filter(code => code && !/^UGC-\d+$/.test(code))));
    },
    staleTime: 5 * 60 * 1000,
    gcTime: 30 * 60 * 1000,
  });

  const savedCodes = user ? savedCoursesQuery.data ?? [] : [];
  const isLoading = Boolean(user) && savedCoursesQuery.isPending;
  const error = savedCoursesQuery.error instanceof Error ? savedCoursesQuery.error.message : null;

  const refresh = useCallback(async () => {
    if (user) await savedCoursesQuery.refetch();
  }, [savedCoursesQuery, user]);

  // A course and its individual campus offerings have distinct bookmark keys.
  const savedSet = useMemo(() => new Set(savedCodes), [savedCodes]);
  const isSaved = useCallback((code: string) => savedSet.has(code.trim()), [savedSet]);
  const pending = useRef(new Set<string>());

  const toggle = useCallback(
    async (uniCode: string) => {
      if (!user) throw new Error('Please sign in to save courses');
      const code = uniCode.trim();
      if (!code || /^UGC-\d+$/.test(code)) throw new Error('Course code unavailable');
      const requestKey = JSON.stringify([user.id, code]);
      if (pending.current.has(requestKey)) throw new Error('Bookmark update already in progress');
      const current = queryClient.getQueryData<string[]>(key);
      if (!current) throw new Error('Please reload your saved courses and try again');
      pending.current.add(requestKey);
      try {
        const removing = current.includes(code);
        if (removing) await savedCoursesApiService.removeSavedCourse(code);
        else await savedCoursesApiService.addSavedCourse(code);
        await queryClient.cancelQueries({ queryKey: key, exact: true });
        // Merge only this confirmed change, even if other saves finished meanwhile.
        queryClient.setQueryData<string[]>(key, previous => {
          if (!previous) return previous;
          if (removing) return previous.filter(item => item !== code);
          return previous.includes(code) ? previous : [code, ...previous];
        });
      } catch (error) {
        void queryClient.invalidateQueries({ queryKey: key, exact: true });
        throw error;
      } finally {
        pending.current.delete(requestKey);
      }
    },
    [queryClient, key, user]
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
