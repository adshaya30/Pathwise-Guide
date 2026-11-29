'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  afterOlApiService,
  AcademicCourseDto,
  AcademicStreamDto,
  AcademicUniCodeDto,
  AcademicOlRequirementDto,
  AcademicSubjectDto,
} from '@/services/afterOlApiService';
import { afterOlKeys } from './afterOlKeys';

export interface AllAfterOlPathwayData {
  courses: AcademicCourseDto[];
  streams: AcademicStreamDto[];
  uniCodes: AcademicUniCodeDto[];
  olRequirements: AcademicOlRequirementDto[];
  subjects: AcademicSubjectDto[];
}

const DEFAULT_STALE_TIME = 15 * 60 * 1000; // 15 mins fresh
const DEFAULT_GC_TIME = 60 * 60 * 1000;    // 60 mins cache life

/**
 * Hook to fetch and cache all official UGC courses for After O/L.
 * Instant cache hits on revisits — zero loading spinners!
 */
export function useAcademicCourses(enabled = true) {
  const queryClient = useQueryClient();
  return useQuery<AcademicCourseDto[]>({
    queryKey: afterOlKeys.courses(),
    queryFn: () => afterOlApiService.getAcademicCourses(),
    enabled,
    staleTime: DEFAULT_STALE_TIME,
    gcTime: DEFAULT_GC_TIME,
    refetchOnMount: false,
    refetchOnWindowFocus: false,
    placeholderData: (previousData) =>
      previousData ?? queryClient.getQueryData<AllAfterOlPathwayData>(afterOlKeys.allPathwayData())?.courses,
  });
}

/**
 * Hook to fetch and cache all official A/L stream definitions.
 */
export function useAcademicStreams(enabled = true) {
  const queryClient = useQueryClient();
  return useQuery<AcademicStreamDto[]>({
    queryKey: afterOlKeys.streams(),
    queryFn: () => afterOlApiService.getAcademicStreams(),
    enabled,
    staleTime: DEFAULT_STALE_TIME,
    gcTime: DEFAULT_GC_TIME,
    refetchOnMount: false,
    refetchOnWindowFocus: false,
    placeholderData: (previousData) =>
      previousData ?? queryClient.getQueryData<AllAfterOlPathwayData>(afterOlKeys.allPathwayData())?.streams,
  });
}

/**
 * Hook to fetch and cache all university campus offerings (UniCodes).
 */
export function useAcademicUniCodes(enabled = true) {
  const queryClient = useQueryClient();
  return useQuery<AcademicUniCodeDto[]>({
    queryKey: afterOlKeys.uniCodes(),
    queryFn: () => afterOlApiService.getAcademicUniCodes(),
    enabled,
    staleTime: DEFAULT_STALE_TIME,
    gcTime: DEFAULT_GC_TIME,
    refetchOnMount: false,
    refetchOnWindowFocus: false,
    placeholderData: (previousData) =>
      previousData ?? queryClient.getQueryData<AllAfterOlPathwayData>(afterOlKeys.allPathwayData())?.uniCodes,
  });
}

/**
 * Hook to fetch and cache official G.C.E. O/L minimum requirements.
 */
export function useAcademicOlRequirements(enabled = true) {
  const queryClient = useQueryClient();
  return useQuery<AcademicOlRequirementDto[]>({
    queryKey: afterOlKeys.olRequirements(),
    queryFn: () => afterOlApiService.getAcademicOlRequirements(),
    enabled,
    staleTime: DEFAULT_STALE_TIME,
    gcTime: DEFAULT_GC_TIME,
    refetchOnMount: false,
    refetchOnWindowFocus: false,
    placeholderData: (previousData) =>
      previousData ?? queryClient.getQueryData<AllAfterOlPathwayData>(afterOlKeys.allPathwayData())?.olRequirements,
  });
}

/**
 * Hook to fetch and cache all approved A/L subjects.
 */
export function useAcademicSubjects(enabled = true) {
  const queryClient = useQueryClient();
  return useQuery<AcademicSubjectDto[]>({
    queryKey: afterOlKeys.subjects(),
    queryFn: () => afterOlApiService.getAcademicSubjects(),
    enabled,
    staleTime: DEFAULT_STALE_TIME,
    gcTime: DEFAULT_GC_TIME,
    refetchOnMount: false,
    refetchOnWindowFocus: false,
    placeholderData: (previousData) =>
      previousData ?? queryClient.getQueryData<AllAfterOlPathwayData>(afterOlKeys.allPathwayData())?.subjects,
  });
}

/**
 * Unified hook that fetches and caches the complete After O/L pathway dataset in parallel.
 * Keeps all 5 datasets in memory for instant transitions between Goal, Streams, Subjects, Courses, and Universities!
 */
export function useAllAfterOlPathwayData(enabled = true) {
  const queryClient = useQueryClient();
  return useQuery<AllAfterOlPathwayData>({
    queryKey: afterOlKeys.allPathwayData(),
    queryFn: async () => {
      const [courses, streams, uniCodes, olRequirements, subjects] = await Promise.all([
        afterOlApiService.getAcademicCourses(),
        afterOlApiService.getAcademicStreams(),
        afterOlApiService.getAcademicUniCodes(),
        afterOlApiService.getAcademicOlRequirements(),
        afterOlApiService.getAcademicSubjects(),
      ]);

      // Seed individual queries as well so any page using individual hooks gets an instant cache hit
      queryClient.setQueryData(afterOlKeys.courses(), courses);
      queryClient.setQueryData(afterOlKeys.streams(), streams);
      queryClient.setQueryData(afterOlKeys.uniCodes(), uniCodes);
      queryClient.setQueryData(afterOlKeys.olRequirements(), olRequirements);
      queryClient.setQueryData(afterOlKeys.subjects(), subjects);

      return { courses, streams, uniCodes, olRequirements, subjects };
    },
    enabled,
    staleTime: DEFAULT_STALE_TIME,
    gcTime: DEFAULT_GC_TIME,
    refetchOnMount: false,
    refetchOnWindowFocus: false,
    placeholderData: (previousData) => previousData,
  });
}

/**
 * Query invalidator helper
 */
export function useInvalidateAfterOlQueries() {
  const client = useQueryClient();
  return {
    invalidateAll: () => client.invalidateQueries({ queryKey: afterOlKeys.all }),
    invalidateCourses: () => client.invalidateQueries({ queryKey: afterOlKeys.courses() }),
    invalidateStreams: () => client.invalidateQueries({ queryKey: afterOlKeys.streams() }),
    invalidateUniCodes: () => client.invalidateQueries({ queryKey: afterOlKeys.uniCodes() }),
    invalidateOlRequirements: () => client.invalidateQueries({ queryKey: afterOlKeys.olRequirements() }),
    invalidateSubjects: () => client.invalidateQueries({ queryKey: afterOlKeys.subjects() }),
    invalidateAllPathwayData: () => client.invalidateQueries({ queryKey: afterOlKeys.allPathwayData() }),
  };
}
