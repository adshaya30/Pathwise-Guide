'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  getCourses,
  createCourse,
  updateCourse,
  deleteCourse,
  getUniCodes,
  createUniCode,
  updateUniCode,
  deleteUniCode,
  getCutoffs,
  createCutoff,
  updateCutoff,
  deleteCutoff,
  deleteAllCutoffs,
  getArtsBaskets,
  createArtsBasket,
  updateArtsBasket,
  deleteArtsBasket,
  getDashboardStats,
  getStreams,
  getOlRequirements,
  getSpecialProvisions,
  getDocuments,
  getExtractedRecords,
  getSubjects,
} from '@/services/adminApi';
import { Course, UniCode, Cutoff, ArtsBasket, Stream, OlRequirement, SpecialProvision, Subject } from '@/types/admin';

// -------------------------------------------------------------
// Query Keys Constants
// -------------------------------------------------------------
export const queryKeys = {
  dashboardStats: ['admin', 'dashboard-stats'] as const,
  courses: ['admin', 'courses'] as const,
  uniCodes: ['admin', 'uni-codes'] as const,
  cutoffs: (year?: string) => ['admin', 'cutoffs', year || 'all'] as const,
  artsBaskets: ['admin', 'arts-baskets'] as const,
  streams: ['admin', 'streams'] as const,
  olRequirements: ['admin', 'ol-requirements'] as const,
  specialProvisions: ['admin', 'special-provisions'] as const,
  documents: ['admin', 'documents'] as const,
  subjects: ['admin', 'subjects'] as const,
  extractedRecords: (status?: string, moduleType?: string) =>
    ['admin', 'extracted-records', status || 'all', moduleType || 'all'] as const,
};

// -------------------------------------------------------------
// Courses Hooks
// -------------------------------------------------------------
export function useCoursesQuery() {
  return useQuery({
    queryKey: queryKeys.courses,
    queryFn: getCourses,
  });
}

// -------------------------------------------------------------
// Uni-Codes (University Courses) Hooks
// -------------------------------------------------------------
export function useUniCodesQuery() {
  return useQuery({
    queryKey: queryKeys.uniCodes,
    queryFn: getUniCodes,
  });
}

// -------------------------------------------------------------
// Cutoffs Hooks
// -------------------------------------------------------------
export function useCutoffsQuery(academicYear?: string) {
  return useQuery({
    queryKey: queryKeys.cutoffs(academicYear),
    queryFn: () => getCutoffs(academicYear || undefined),
  });
}

// -------------------------------------------------------------
// Arts Baskets Hooks
// -------------------------------------------------------------
export function useArtsBasketsQuery() {
  return useQuery({
    queryKey: queryKeys.artsBaskets,
    queryFn: getArtsBaskets,
  });
}

// -------------------------------------------------------------
// Dashboard Stats Hook
// -------------------------------------------------------------
export function useDashboardStatsQuery() {
  return useQuery({
    queryKey: queryKeys.dashboardStats,
    queryFn: getDashboardStats,
  });
}

// -------------------------------------------------------------
// Streams Hook
// -------------------------------------------------------------
export function useStreamsQuery() {
  return useQuery({
    queryKey: queryKeys.streams,
    queryFn: getStreams,
  });
}

// -------------------------------------------------------------
// Subjects Hook
// -------------------------------------------------------------
export function useSubjectsQuery() {
  return useQuery({
    queryKey: queryKeys.subjects,
    queryFn: getSubjects,
  });
}

// -------------------------------------------------------------
// O/L Requirements Hook
// -------------------------------------------------------------
export function useOlRequirementsQuery() {
  return useQuery({
    queryKey: queryKeys.olRequirements,
    queryFn: getOlRequirements,
  });
}

// -------------------------------------------------------------
// Special Provisions Hook
// -------------------------------------------------------------
export function useSpecialProvisionsQuery() {
  return useQuery({
    queryKey: queryKeys.specialProvisions,
    queryFn: getSpecialProvisions,
  });
}

// -------------------------------------------------------------
// Documents Hook
// -------------------------------------------------------------
export function useDocumentsQuery() {
  return useQuery({
    queryKey: queryKeys.documents,
    queryFn: getDocuments,
  });
}

// -------------------------------------------------------------
// Extracted Records Hook
// -------------------------------------------------------------
export function useExtractedRecordsQuery(status?: string, moduleType?: string) {
  return useQuery({
    queryKey: queryKeys.extractedRecords(status, moduleType),
    queryFn: () => getExtractedRecords(status, moduleType),
  });
}
