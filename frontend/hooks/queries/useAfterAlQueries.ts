'use client';

import { useTranslation } from 'react-i18next';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  afterAlApiService,
  type AlResultResponse,
  type CutoffFilterOptions,
  type CutoffItem,
  type EligibilitySummary,
} from '@/services/afterAlApiService';
import { studentQueryKeys } from '@/lib/queryKeys';
import {
  buildEvaluatedCourses,
  groupCoursesByUniversity,
  mapApiCoursesToEvaluated,
  mapApiUniversityGroups,
  type EvaluatedCourse,
  type UniversityGroup,
} from '@/utils/eligibilityUtils';

export interface StudentCatalogData {
  eligibility: EligibilitySummary | null;
  courses: EvaluatedCourse[];
  byUniversity: UniversityGroup[];
}

const DEFAULT_STALE_TIME = 15 * 60 * 1000; // 15 mins fresh
const DEFAULT_GC_TIME = 60 * 60 * 1000;    // 60 mins cache life

export function useStudentLatestResults(enabled = true) {
  return useQuery<AlResultResponse | null>({
    queryKey: studentQueryKeys.latestResults(),
    queryFn: () => afterAlApiService.getLatestResults(),
    enabled,
    staleTime: DEFAULT_STALE_TIME,
    gcTime: DEFAULT_GC_TIME,
    refetchOnMount: false,
    refetchOnWindowFocus: false,
    placeholderData: (previousData) => previousData,
  });
}

export async function fetchStudentCatalog(latestResult: AlResultResponse, language?: string): Promise<StudentCatalogData> {
  try {
    const universitiesResponse = await afterAlApiService.getUniversities({ filter: 'all', language });
    const summary = universitiesResponse.summary ?? null;
    const groupedCourses = (universitiesResponse.universities ?? []).flatMap((uni) => uni.courses ?? []);
    const courses = mapApiCoursesToEvaluated(groupedCourses, latestResult);
    const byUniversity = mapApiUniversityGroups(universitiesResponse.universities ?? [], latestResult);
    return { eligibility: summary, courses, byUniversity };
  } catch (catalogError) {
    console.warn('Catalog API unavailable, falling back to evaluate/cutoffs:', catalogError);
  }

  let summary = latestResult.eligibilitySummary;
  const backendItems = summary?.eligibleUniCodes ?? summary?.eligibleCourses ?? [];

  if (backendItems.length === 0) {
    try {
      summary = await afterAlApiService.evaluateEligibility();
    } catch (evaluateError) {
      console.warn('Eligibility evaluation fallback failed:', evaluateError);
    }
  }

  let cutoffs: CutoffItem[] = [];
  if ((summary?.eligibleUniCodes ?? summary?.eligibleCourses ?? []).length === 0) {
    cutoffs = await afterAlApiService.getCutoffMarks({
      district: latestResult.district,
      academicYear: latestResult.examYear || '2025/26',
    });
  }

  const evaluated = buildEvaluatedCourses(latestResult, summary, cutoffs);
  return {
    eligibility: summary ?? null,
    courses: evaluated,
    byUniversity: groupCoursesByUniversity(evaluated),
  };
}

export function useStudentCatalog(latestResult: AlResultResponse | null) {
  const hasValidResult = Boolean(
    latestResult &&
    latestResult.zScore !== undefined &&
    latestResult.zScore !== null &&
    latestResult.district
  );

  const { i18n } = useTranslation();
  const lang = i18n.language;

  const studentKey = hasValidResult && latestResult
    ? `${latestResult.id}_${latestResult.updatedAt || latestResult.createdAt}_${latestResult.zScore}_${latestResult.district}_${lang}`
    : `none_${lang}`;

  return useQuery<StudentCatalogData>({
    queryKey: [...studentQueryKeys.catalog(studentKey), lang],
    queryFn: () => fetchStudentCatalog(latestResult!, lang),
    enabled: hasValidResult,
    staleTime: DEFAULT_STALE_TIME,
    gcTime: DEFAULT_GC_TIME,
    refetchOnMount: false,
    refetchOnWindowFocus: false,
  });
}

export function useStudentCutoffMarks(
  params?: { academicYear?: string; district?: string; search?: string },
  enabled = true
) {
  const { i18n } = useTranslation();
  return useQuery<CutoffItem[]>({
    queryKey: [...studentQueryKeys.cutoffs(params ?? {}), i18n.language],
    queryFn: () => afterAlApiService.getCutoffMarks(params),
    enabled,
    staleTime: DEFAULT_STALE_TIME,
    gcTime: DEFAULT_GC_TIME,
    refetchOnMount: false,
    refetchOnWindowFocus: false,
  });
}

export function useCutoffFilters(enabled = true) {
  return useQuery<CutoffFilterOptions>({
    queryKey: studentQueryKeys.cutoffFilters(),
    queryFn: () => afterAlApiService.getCutoffFilters().catch(() => ({ academicYears: [], districts: [] })),
    enabled,
    staleTime: 30 * 60 * 1000,
    gcTime: 60 * 60 * 1000,
  });
}

export function useCourseDetail(uniCode: string | null | undefined, enabled = true) {
  const { i18n } = useTranslation();
  return useQuery({
    queryKey: [...studentQueryKeys.courseDetail(uniCode || 'none'), i18n.language],
    queryFn: () => afterAlApiService.getCourseDetail(uniCode!),
    enabled: Boolean(uniCode) && enabled,
    staleTime: 15 * 60 * 1000,
    gcTime: 30 * 60 * 1000,
  });
}

export function useInvalidateStudentQueries() {
  const client = useQueryClient();
  return {
    invalidateAll: () => client.invalidateQueries({ queryKey: studentQueryKeys.all }),
    invalidateAfterAl: () => client.invalidateQueries({ queryKey: studentQueryKeys.afterAl }),
    invalidateLatestResults: () => client.invalidateQueries({ queryKey: studentQueryKeys.latestResults() }),
    invalidateCatalog: () => client.invalidateQueries({ queryKey: ['student', 'after-al', 'catalog'] }),
    invalidateCutoffs: () => client.invalidateQueries({ queryKey: studentQueryKeys.cutoffsRoot }),
    invalidateSavedCourses: () => client.invalidateQueries({ queryKey: studentQueryKeys.savedCourses() }),
  };
}
