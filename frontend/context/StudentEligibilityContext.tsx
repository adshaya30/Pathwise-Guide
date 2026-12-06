'use client';

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  type FC,
  type ReactNode,
} from 'react';
import type {
  AlResultResponse,
  EligibilitySummary,
} from '@/services/afterAlApiService';
import {
  computeEligibilityCounts,
  type EligibilityCounts,
  type EvaluatedCourse,
  type UniversityGroup,
} from '@/utils/eligibilityUtils';
import {
  useStudentLatestResults,
  useStudentCatalog,
} from '@/hooks/queries/useAfterAlQueries';

import { useAuth } from '@/context/AuthContext';

interface StudentEligibilityContextValue {
  result: AlResultResponse | null;
  eligibility: EligibilitySummary | null;
  courses: EvaluatedCourse[];
  byUniversity: UniversityGroup[];
  counts: EligibilityCounts;
  hasResult: boolean;
  studentZ: number;
  isLoading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
}

const StudentEligibilityContext = createContext<StudentEligibilityContextValue | null>(null);

const EMPTY_COURSES: EvaluatedCourse[] = [];
const EMPTY_UNIVERSITIES: UniversityGroup[] = [];

export const StudentEligibilityProvider: FC<{ children: ReactNode }> = ({ children }) => {
  const { isAuthenticated } = useAuth();
  const resultsQuery = useStudentLatestResults(isAuthenticated);
  const result = isAuthenticated ? resultsQuery.data ?? null : null;

  const hasValidResult = Boolean(
    result &&
    result.zScore !== undefined &&
    result.zScore !== null &&
    Boolean(result.district)
  );

  const catalogQuery = useStudentCatalog(result);

  const courses = hasValidResult && catalogQuery.data?.courses ? catalogQuery.data.courses : EMPTY_COURSES;
  const byUniversity = hasValidResult && catalogQuery.data?.byUniversity ? catalogQuery.data.byUniversity : EMPTY_UNIVERSITIES;
  const eligibility = hasValidResult && catalogQuery.data?.eligibility ? catalogQuery.data.eligibility : null;

  const isLoading =
    (isAuthenticated && resultsQuery.isPending && !resultsQuery.data) ||
    (hasValidResult && catalogQuery.isPending && !catalogQuery.data);

  const error = resultsQuery.error instanceof Error
    ? resultsQuery.error.message
    : catalogQuery.error instanceof Error
      ? catalogQuery.error.message
      : null;

  const refresh = useCallback(async () => {
    if (!isAuthenticated) return;
    const res = await resultsQuery.refetch();
    if (res.data) {
      await catalogQuery.refetch();
    }
  }, [resultsQuery, catalogQuery, isAuthenticated]);

  const hasResult = Boolean(result && result.zScore !== undefined && result.zScore !== null);
  const studentZ = hasResult ? Number(result!.zScore) : 0;
  const counts = useMemo(() => computeEligibilityCounts(courses), [courses]);

  const value = useMemo(
    () => ({
      result,
      eligibility,
      courses,
      byUniversity,
      counts,
      hasResult,
      studentZ,
      isLoading,
      error,
      refresh,
    }),
    [result, eligibility, courses, byUniversity, counts, hasResult, studentZ, isLoading, error, refresh]
  );

  return (
    <StudentEligibilityContext.Provider value={value}>{children}</StudentEligibilityContext.Provider>
  );
};

// eslint-disable-next-line react-refresh/only-export-components
export function useStudentEligibility(): StudentEligibilityContextValue {
  const context = useContext(StudentEligibilityContext);
  if (!context) {
    throw new Error('useStudentEligibility must be used within a StudentEligibilityProvider');
  }
  return context;
}
