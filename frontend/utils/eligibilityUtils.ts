import type { EligibilityStatus } from '@/components/common/EligibilityBadge';
import type {
  AlResultResponse,
  ApiUniversityGroup,
  CutoffItem,
  EligibilitySummary,
  EligibleCourseItem,
} from '@/services/afterAlApiService';
import { formatUniversityName } from '@/constants/universities';

export interface EvaluatedCourse {
  id: string;
  uniCode: string;
  courseCode?: string;
  courseName: string;
  university: string;
  cutoff: number | null;
  zScoreDiff: number | null;
  hasAptitudeTest: boolean;
  status: EligibilityStatus;
  explanation: string;
  chanceCategory?: string;
  prerequisitesMet?: string;
  olRequirementsSummary?: string;
  proposedIntake?: number;
  mediumOfInstruction?: string;
  selectionMethod?: string;
  stream?: string;
  disadvantagedQuotaApplied?: boolean;
  durationYears?: number;
  durationLabel?: string;
  facultyOrSelection?: string;
  alPrerequisitesSummary?: string;
  alMinimumGrade?: string;
  aptitudeTestNotes?: string;
  source: 'backend' | 'cutoff';
}

export function mapBackendEligibilityStatus(status?: string): EligibilityStatus | null {
  switch (status) {
    case 'ELIGIBLE':
      return 'Eligible';
    case 'NEEDS_REVIEW':
      return 'Needs review';
    case 'NOT_ELIGIBLE':
      return 'Not eligible';
    default:
      return null;
  }
}

export interface EligibilityCounts {
  all: number;
  eligible: number;
  needsReview: number;
  notEligible: number;
}

export interface UniversityGroup {
  id: string;
  code: string;
  name: string;
  location: string;
  courses: EvaluatedCourse[];
  eligibleCount: number;
  totalMatchedCount: number;
}

export function getStudentGrades(result: AlResultResponse | null): string[] {
  if (!result) return [];
  return [result.subject1Grade, result.subject2Grade, result.subject3Grade].filter(Boolean) as string[];
}

export function hasFailedSubject(result: AlResultResponse | null): boolean {
  return getStudentGrades(result).some((grade) => grade === 'F');
}

export function resolveEligibilityStatus(params: {
  hasFailedSubject: boolean;
  hasAptitudeTest: boolean;
  zScoreDiff: number | null;
  chanceCategory?: string;
  olRequirementsMet?: boolean;
}): EligibilityStatus {
  if (params.hasFailedSubject) return 'Not eligible';
  if (params.olRequirementsMet === false) return 'Needs review';
  // Strict cutoff requirement: Student Z-score must be at or above cutoff Z-score (zScoreDiff >= 0)
  if (params.zScoreDiff === null) return 'Needs review';
  if (params.zScoreDiff < 0) return 'Not eligible';
  // A cutoff by itself cannot confirm subject and grade eligibility.
  return 'Needs review';
}

export function buildExplanation(
  status: EligibilityStatus,
  examYear: string,
  prerequisitesMet?: string,
  olRequirementsSummary?: string,
  hasAptitudeTest?: boolean
): string {
  const olPart = olRequirementsSummary ? `O/L: ${olRequirementsSummary}` : '';

  if (status === 'Not eligible') {
    if (
      prerequisitesMet &&
      !prerequisitesMet.toLowerCase().includes('eligibility met') &&
      !prerequisitesMet.toLowerCase().includes('prerequisites met')
    ) {
      if (prerequisitesMet.toLowerCase().includes('o/l')) {
        return prerequisitesMet;
      }
      return [prerequisitesMet, olPart].filter(Boolean).join(' • ');
    }
    return prerequisitesMet || "Cutoff Z-Score requirement not met, or minimum A/L subject combination or O/L criteria not fulfilled.";
  }

  if (status === 'Needs review') {
    return prerequisitesMet || (hasAptitudeTest
      ? 'An aptitude or practical test is required.'
      : 'Check your O/L results and course requirements.');
  }

  // Eligible
  const parts = [
    `Meets the checked subject and grade requirements for ${examYear || '2025/26'}`,
    olPart
  ].filter(Boolean);
  return parts.join(' • ');
}

function parseNumericScore(value: unknown): number | null {
  if (typeof value !== 'number' && (typeof value !== 'string' || !value.trim())) return null;
  const score = Number(value);
  return Number.isFinite(score) ? score : null;
}

export function formatCutoff(cutoff: number | null): string {
  return cutoff === null ? 'N/A' : cutoff.toFixed(4);
}

export function compareCutoffDescending(a: number | null, b: number | null): number {
  if (a === null) return b === null ? 0 : 1;
  if (b === null) return -1;
  return b - a;
}

export function formatZScoreDiff(diff: number | null): string {
  if (diff === null) return '—';
  return `${diff >= 0 ? '+' : ''}${diff.toFixed(4)}`;
}

export function getUniversityCode(name: string): string {
  const lower = name.toLowerCase();
  if (lower.includes('colombo') && lower.includes('computing')) return 'UCSC';
  if (lower.includes('colombo')) return 'UOC';
  if (lower.includes('moratuwa')) return 'UOM';
  if (lower.includes('peradeniya')) return 'UOP';
  if (lower.includes('jayewardenepura') || lower.includes('sjp')) return 'USJ';
  if (lower.includes('kelaniya')) return 'UOK';
  if (lower.includes('ruhuna')) return 'UOR';
  if (lower.includes('jaffna')) return 'UOJ';
  if (lower.includes('sabaragamuwa')) return 'SUSL';
  if (lower.includes('wayamba')) return 'WUSL';
  if (lower.includes('uva') || lower.includes('wellassa')) return 'UWU';
  if (lower.includes('south eastern')) return 'SEUSL';
  if (lower.includes('eastern')) return 'EUSL';
  if (lower.includes('rajarata')) return 'RUSL';
  if (lower.includes('visual') || lower.includes('performing')) return 'UVPA';
  if (lower.includes('vavuniya')) return 'VAV';
  return name.substring(0, 4).toUpperCase();
}

export const UNIVERSITY_LOCATIONS: Record<string, string> = {
  UOC: 'Colombo',
  UOM: 'Moratuwa',
  UOP: 'Kandy',
  USJ: 'Nugegoda',
  UOK: 'Kelaniya',
  UOR: 'Matara',
  UOJ: 'Jaffna',
  SUSL: 'Belihuloya',
  WUSL: 'Kuliyapitiya',
  UWU: 'Badulla',
  SEUSL: 'Oluvil',
  EUSL: 'Batticaloa',
  RUSL: 'Mihintale',
  UVPA: 'Colombo',
  GWAI: 'Gampaha',
  SVIAS: 'Vavuniya',
};

function detectAptitudeFromName(degreeName: string): boolean {
  const lower = degreeName.toLowerCase();
  return (
    lower.includes('architecture') ||
    lower.includes('design') ||
    lower.includes('sports') ||
    lower.includes('aptitude') ||
    lower.includes('music') ||
    lower.includes('dance') ||
    lower.includes('art')
  );
}

export function mapBackendItemToEvaluated(
  item: EligibleCourseItem,
  result: AlResultResponse,
  index: number
): EvaluatedCourse {
  const studentZ = parseNumericScore(result.zScore);
  const cutoff = parseNumericScore(item.cutoffZScore ?? item.cutoffMark);
  const zScoreDiff = studentZ === null || cutoff === null ? null : studentZ - cutoff;
  const failed = hasFailedSubject(result);
  const hasAptitudeTest = Boolean(item.hasAptitudeTest);
  let status =
    mapBackendEligibilityStatus(item.eligibilityStatus) ??
    resolveEligibilityStatus({
      hasFailedSubject: failed,
      hasAptitudeTest,
      zScoreDiff,
      chanceCategory: item.chanceCategory,
      olRequirementsMet: item.olRequirementsMet,
    });

  // Missing district cutoff data must never be treated as a zero threshold.
  // Keep confirmed failures, including negative numeric cutoffs.
  if (failed || (zScoreDiff !== null && zScoreDiff < 0)) {
    status = 'Not eligible';
  } else if ((zScoreDiff === null || hasAptitudeTest || item.olRequirementsMet === false) && status === 'Eligible') {
    status = 'Needs review';
  }

  const missingCutoffNote = 'District cutoff unavailable. Check published UGC requirements.';
  const prerequisites = cutoff === null && status === 'Needs review'
    ? item.prerequisitesMet?.includes('District cutoff unavailable')
      ? item.prerequisitesMet
      : [missingCutoffNote, item.prerequisitesMet && item.prerequisitesMet !== 'Minimum Eligibility met' ? item.prerequisitesMet : undefined]
          .filter(Boolean).join(' ')
    : item.prerequisitesMet;

  const uniCode = item.uniCode?.trim() || `UGC-${index + 1}`;
  const university = formatUniversityName(item.universityName) || item.universityName;

  return {
    id: `backend-${uniCode}-${item.courseName}`,
    uniCode,
    courseName: item.courseName,
    university,
    cutoff,
    zScoreDiff,
    hasAptitudeTest,
    status,
    explanation: buildExplanation(status, result.examYear, prerequisites, item.olRequirementsSummary, hasAptitudeTest),
    chanceCategory: status === 'Needs review' ? 'NEEDS_REVIEW' : status === 'Not eligible' ? 'NOT_ELIGIBLE' : item.chanceCategory,
    prerequisitesMet: prerequisites,
    olRequirementsSummary: item.olRequirementsSummary,
    proposedIntake: item.proposedIntake,
    mediumOfInstruction: item.mediumOfInstruction,
    selectionMethod: item.selectionMethod,
    stream: item.stream,
    disadvantagedQuotaApplied: item.disadvantagedQuotaApplied,
    durationYears: item.durationYears,
    durationLabel: item.durationLabel,
    facultyOrSelection: item.facultyOrSelection,
    alPrerequisitesSummary: item.alPrerequisitesSummary,
    alMinimumGrade: item.alMinimumGrade,
    aptitudeTestNotes: item.aptitudeTestNotes,
    source: 'backend',
  };
}

export function mapCutoffToEvaluated(
  cutoff: CutoffItem,
  result: AlResultResponse,
  index: number
): EvaluatedCourse | null {
  if (!cutoff.degree || cutoff.degree.includes('---') || cutoff.degree.startsWith(':') || cutoff.zScore === null) {
    return null;
  }

  const studentZ = parseNumericScore(result.zScore);
  const cutoffValue = parseNumericScore(cutoff.zScore);
  if (cutoffValue === null) return null;
  const zScoreDiff = studentZ === null ? null : studentZ - cutoffValue;
  const hasAptitudeTest = detectAptitudeFromName(cutoff.degree);
  const failed = hasFailedSubject(result);
  const status = resolveEligibilityStatus({
    hasFailedSubject: failed,
    hasAptitudeTest,
    zScoreDiff,
  });


  const university = formatUniversityName(cutoff.university) || cutoff.university;

  return {
    id: `cutoff-${cutoff.id ?? index}-${cutoff.degree}`,
    uniCode: `UGC-${index + 1}`,
    courseName: cutoff.degree,
    university,
    cutoff: cutoffValue,
    zScoreDiff,
    hasAptitudeTest,
    status,
    explanation: buildExplanation(status, result.examYear, undefined, undefined, hasAptitudeTest),
    source: 'cutoff',
  };
}

export function mapApiCoursesToEvaluated(
  courses: EligibleCourseItem[],
  result: AlResultResponse
): EvaluatedCourse[] {
  return courses.map((item, index) => mapBackendItemToEvaluated(item, result, index));
}

export function mapApiUniversityGroups(
  groups: ApiUniversityGroup[],
  result: AlResultResponse
): UniversityGroup[] {
  return groups.map((uni) => {
    const courses = mapApiCoursesToEvaluated(uni.courses, result);
    return {
      id: uni.id,
      code: uni.code,
      name: uni.name,
      location: UNIVERSITY_LOCATIONS[uni.code] || 'Sri Lanka',
      eligibleCount: courses.filter((course) => course.status === 'Eligible').length,
      totalMatchedCount: courses.length,
      courses,
    };
  });
}

export function buildEvaluatedCourses(
  result: AlResultResponse,
  eligibility: EligibilitySummary | null | undefined,
  cutoffs: CutoffItem[]
): EvaluatedCourse[] {
  const backendItems = eligibility?.eligibleUniCodes ?? eligibility?.eligibleCourses ?? [];

  if (backendItems.length > 0) {
    return backendItems.map((item, index) => mapBackendItemToEvaluated(item, result, index));
  }

  return cutoffs
    .map((cutoff, index) => mapCutoffToEvaluated(cutoff, result, index))
    .filter((item): item is EvaluatedCourse => item !== null);
}

export function computeEligibilityCounts(courses: EvaluatedCourse[]): EligibilityCounts {
  return {
    all: courses.length,
    eligible: courses.filter((c) => c.status === 'Eligible').length,
    needsReview: courses.filter((c) => c.status === 'Needs review').length,
    notEligible: courses.filter((c) => c.status === 'Not eligible').length,
  };
}

export interface CourseComparisonItem {
  id: string;
  uniCode: string;
  courseName: string;
  university: string;
  faculty: string;
  duration: string;
  requiredGrades: string;
  alPrerequisites?: string;
  olRequirements?: string;
  olRequirementsSummary?: string;
  stream?: string;
  cutoff: number | null;
  zScoreDiff: number | null;
  status: EligibilityStatus;
  hasAptitudeTest: boolean;
  notes?: string;
  source: string;
  chanceCategory?: string;
  prerequisitesMet?: string;
  proposedIntake?: number;
  mediumOfInstruction?: string;
}

export function mapEvaluatedToComparisonItem(
  course: EvaluatedCourse,
  examYear: string
): CourseComparisonItem {
  const alPrerequisites =
    course.alPrerequisitesSummary ||
    course.prerequisitesMet ||
    'Minimum A/L subject requirements for your stream';
  const olRequirements = course.olRequirementsSummary || 'No published O/L requirements';

  return {
    id: course.id,
    uniCode: course.uniCode,
    courseName: course.courseName,
    university: course.university,
    faculty: course.facultyOrSelection || course.selectionMethod || 'Merit & District Quota',
    duration: course.durationLabel || (course.durationYears != null ? `${course.durationYears} years` : '3 / 4 years'),
    requiredGrades: [alPrerequisites, olRequirements].filter(Boolean).join(' · '),
    alPrerequisites,
    olRequirements,
    olRequirementsSummary: course.olRequirementsSummary,
    stream: course.stream,
    cutoff: course.cutoff,
    zScoreDiff: course.zScoreDiff,
    status: course.status,
    hasAptitudeTest: course.hasAptitudeTest,
    notes:
      course.aptitudeTestNotes ||
      (course.hasAptitudeTest
        ? 'Requires passing the UGC Aptitude Test and interview criteria'
        : undefined),
    source: course.source === 'backend' ? `UGC Database (${examYear || '2025/26'})` : `Cutoff data (${examYear || '2025/26'})`,
    chanceCategory: course.chanceCategory,
    prerequisitesMet: course.prerequisitesMet,
    proposedIntake: course.proposedIntake,
    mediumOfInstruction: course.mediumOfInstruction,
  };
}

export function buildComparePath(uniCodes: string[]): string {
  const uniqueCodes = Array.from(new Set(uniCodes.filter(Boolean))).slice(0, 4);
  if (uniqueCodes.length === 0) return '/after-al/compare';
  return `/after-al/compare?courses=${uniqueCodes.map(encodeURIComponent).join(',')}`;
}

export function parseCompareCoursesParam(raw: string | null): string[] {
  if (!raw) return [];
  const items = raw
    .split(',')
    .map((code) => code.trim())
    .filter(Boolean);
  return Array.from(new Set(items)).slice(0, 4);
}

export function groupCoursesByUniversity(courses: EvaluatedCourse[]): UniversityGroup[] {
  const uniMap = new Map<string, UniversityGroup>();

  courses.forEach((course) => {
    const code = getUniversityCode(course.university);
    const existing = uniMap.get(course.university);

    if (existing) {
      existing.courses.push(course);
      return;
    }

    uniMap.set(course.university, {
      id: code.toLowerCase(),
      code,
      name: course.university,
      location: UNIVERSITY_LOCATIONS[code] || 'Sri Lanka',
      courses: [course],
      eligibleCount: 0,
      totalMatchedCount: 0,
    });
  });

  return Array.from(uniMap.values())
    .map((uni) => {
      const sortedCourses = [...uni.courses].sort((a, b) => compareCutoffDescending(a.cutoff, b.cutoff));
      return {
        ...uni,
        courses: sortedCourses,
        eligibleCount: sortedCourses.filter((c) => c.status === 'Eligible').length,
        totalMatchedCount: sortedCourses.length,
      };
    })
    .sort((a, b) => b.eligibleCount - a.eligibleCount || a.name.localeCompare(b.name));
}

export interface ParsedDegreeTitle {
  programmes: string[];
  note?: string;
}

export function parseDegreeProgrammes(rawTitle?: string | null): ParsedDegreeTitle {
  if (!rawTitle || !rawTitle.trim()) return { programmes: [] };

  let titlePart = rawTitle.trim();
  let note: string | undefined = undefined;

  // Extract note separated by dash like ' - Specialisations allocated after Year 1/2'
  const dashMatch = titlePart.match(/\s+[-–—]\s+(.+)$/);
  if (dashMatch && dashMatch.index !== undefined) {
    note = dashMatch[1].trim();
    titlePart = titlePart.slice(0, dashMatch.index).trim();
  }

  // Split by '/' or ';'
  const splitItems = titlePart
    .split(/\s*[\/;]\s*/)
    .map((s) => s.trim())
    .filter(Boolean);

  return {
    programmes: splitItems.length > 0 ? splitItems : [titlePart],
    note,
  };
}

const GRADE_VALUES: Record<string, number> = {
  A: 4,
  B: 3,
  C: 2,
  S: 1,
  W: 0,
  F: 0,
};

export function isGradeSatisfied(studentGrade?: string | null, requiredGrade?: string | null): boolean {
  if (!requiredGrade || requiredGrade.trim() === '') return true;
  if (!studentGrade || studentGrade.trim() === '') return false;
  const s = studentGrade.trim().toUpperCase();
  const r = requiredGrade.trim().toUpperCase();
  const sVal = GRADE_VALUES[s] ?? (s === 'PASS' ? 1 : 0);
  const rVal = GRADE_VALUES[r] ?? (r === 'PASS' ? 1 : 1);
  return sVal >= rVal;
}

export function checkIsOlMatched(
  studentResult: {
    olMathematics?: string | null;
    olEnglish?: string | null;
    olScience?: string | null;
    olLanguage?: string | null;
  } | null | undefined,
  activeOlRequirement: {
    mathematics?: string | null;
    english?: string | null;
    science?: string | null;
    sinhalaLanguage?: string | null;
    tamilLanguage?: string | null;
  } | null | undefined
): boolean {
  if (!studentResult) return false;
  const hasEnteredOl = Boolean(
    studentResult.olMathematics ||
    studentResult.olEnglish ||
    studentResult.olScience ||
    studentResult.olLanguage
  );
  if (!hasEnteredOl) return false;

  if (activeOlRequirement) {
    const mathOk = isGradeSatisfied(studentResult.olMathematics, activeOlRequirement.mathematics);
    const engOk = isGradeSatisfied(studentResult.olEnglish, activeOlRequirement.english);
    const sciOk = isGradeSatisfied(studentResult.olScience, activeOlRequirement.science);
    const hasLangReq = Boolean(activeOlRequirement.sinhalaLanguage || activeOlRequirement.tamilLanguage);
    const langOk = hasLangReq
      ? isGradeSatisfied(studentResult.olLanguage, activeOlRequirement.sinhalaLanguage) ||
        isGradeSatisfied(studentResult.olLanguage, activeOlRequirement.tamilLanguage)
      : true;
    return mathOk && engOk && sciOk && langOk;
  }

  // Standard O/L: must have passed at least Maths and English (minimum 'S' pass)
  const mathPass = isGradeSatisfied(studentResult.olMathematics, 'S');
  const engPass = isGradeSatisfied(studentResult.olEnglish, 'S');
  return mathPass && engPass;
}
