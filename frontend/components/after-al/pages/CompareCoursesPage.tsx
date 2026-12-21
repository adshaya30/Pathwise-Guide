'use client';

import { useTranslation } from 'react-i18next';
import { getCourseTranslation, getUniversityTranslation } from '@/utils/translationHelpers';

import { useState, useEffect, useMemo, type FC } from 'react';
import { useNavigate, useSearchParams } from '@/lib/routerCompat';
import { Plus, X, Search, GraduationCap, ArrowRight, CheckCircle2, AlertTriangle, XCircle } from 'lucide-react';
import { AfterAlLayout } from '@/components/after-al/AfterAlLayout';
import { ComparisonSkeleton } from '@/components/common/skeleton';
import { useStudentEligibility } from '@/hooks/useStudentEligibility';
import {
  buildComparePath,
  formatCutoff,
  mapEvaluatedToComparisonItem,
  parseCompareCoursesParam,
  type CourseComparisonItem,
} from '@/utils/eligibilityUtils';
import { formatDegreeName, formatUniversityName } from '@/constants/universities';

const COMPARE_STORAGE_KEY = 'pathwise_compare_uni_codes';

// Known common abbreviations / aliases for Sri Lankan state universities & courses
const ALIAS_MAP: Record<string, string[]> = {
  uoc: ['colombo', 'university of colombo'],
  uop: ['peradeniya', 'university of peradeniya'],
  pera: ['peradeniya', 'university of peradeniya'],
  uom: ['moratuwa', 'university of moratuwa'],
  mora: ['moratuwa', 'university of moratuwa'],
  sjp: ['sri jayewardenepura', 'jayewardenepura', 'usjp'],
  usjp: ['sri jayewardenepura', 'jayewardenepura', 'sjp'],
  usj: ['sri jayewardenepura', 'jayewardenepura', 'usjp'],
  jpura: ['sri jayewardenepura', 'jayewardenepura'],
  kln: ['kelaniya', 'university of kelaniya'],
  ruh: ['ruhuna', 'university of ruhuna'],
  jfn: ['jaffna', 'university of jaffna'],
  est: ['eastern', 'eastern university'],
  seu: ['south eastern', 'south eastern university'],
  rjt: ['rajarata', 'rajarata university'],
  wbb: ['wayamba', 'wayamba university'],
  sbv: ['sabaragamuwa', 'sabaragamuwa university'],
  uvt: ['uva wellassa', 'uva wellassa university'],
  med: ['medicine', 'biomedical', 'medical'],
  eng: ['engineering', 'software engineering'],
  mit: ['management and information technology'],
  ict: ['information and communication technology', 'information communication technology'],
  cs: ['computer science', 'computing', 'information technology'],
  it: ['information technology', 'information systems', 'computing'],
  bio: ['biological', 'biotechnology', 'biosystems'],
};

function loadStoredUniCodes(): string[] {
  try {
    const raw = (typeof window !== "undefined" ? localStorage.getItem(COMPARE_STORAGE_KEY) : null);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const filtered = parsed.filter((code): code is string => typeof code === 'string' && Boolean(code.trim()));
    return Array.from(new Set(filtered)).slice(0, 4);
  } catch {
    return [];
  }
}

function saveStoredUniCodes(codes: string[]): void {
  const unique = Array.from(new Set(codes.filter(Boolean))).slice(0, 4);
  (typeof window !== "undefined" && localStorage.setItem(COMPARE_STORAGE_KEY, JSON.stringify(unique)));
}

function deduplicateCourses(courses: CourseComparisonItem[]): CourseComparisonItem[] {
  const seen = new Set<string>();
  const result: CourseComparisonItem[] = [];
  for (const course of courses) {
    const key = (course.uniCode || `${course.courseName}|${course.university}`).trim().toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      result.push(course);
    }
  }
  return result;
}

function limitSelectedCourses(courses: CourseComparisonItem[]): CourseComparisonItem[] {
  return deduplicateCourses(courses).slice(0, 4);
}

export type { CourseComparisonItem };

export const CompareCoursesPage: FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { result, courses, hasResult, isLoading } = useStudentEligibility();
  const [selectedCourses, setSelectedCourses] = useState<CourseComparisonItem[]>([]);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [courseSearchQuery, setCourseSearchQuery] = useState('');
  const [hasInitializedSelection, setHasInitializedSelection] = useState(false);

  const districtName = result?.district || '';
  const examYear = result?.examYear || '2026/27';

  const availableCourses: CourseComparisonItem[] = useMemo(() => {
    if (!hasResult) return [];
    const mapped = courses.map((course) => mapEvaluatedToComparisonItem(course, examYear));
    return deduplicateCourses(mapped);
  }, [courses, examYear, hasResult]);

  const loadCoursesByUniCodes = (uniCodes: string[]): CourseComparisonItem[] => {
    const uniqueCodes = Array.from(new Set(uniCodes.filter(Boolean))).slice(0, 4);
    if (uniqueCodes.length === 0) return [];

    const matched: CourseComparisonItem[] = [];
    for (const code of uniqueCodes) {
      const found = availableCourses.find((c) => c.uniCode.toLowerCase() === code.toLowerCase());
      if (found) {
        matched.push(found);
      }
    }
    return limitSelectedCourses(matched);
  };

  useEffect(() => {
    if (!hasResult || !result || hasInitializedSelection) return;

    const initializeSelection = async () => {
      const urlCodes = parseCompareCoursesParam(searchParams.get('courses'));
      const storedUniCodes = loadStoredUniCodes();
      const preferredCodes = Array.from(new Set((urlCodes.length > 0 ? urlCodes : storedUniCodes).filter(Boolean))).slice(0, 4);

      if (preferredCodes.length > 0) {
        const compared = loadCoursesByUniCodes(preferredCodes);
        if (compared.length > 0) {
          setSelectedCourses(limitSelectedCourses(compared));
          setHasInitializedSelection(true);
          return;
        }
      }

      if (availableCourses.length > 0) {
        setSelectedCourses(limitSelectedCourses(availableCourses));
      }

      setHasInitializedSelection(true);
    };

    void initializeSelection();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [availableCourses, examYear, hasInitializedSelection, hasResult, result, searchParams]);

  useEffect(() => {
    if (!hasInitializedSelection) return;

    const codes = Array.from(new Set(selectedCourses.map((c) => c.uniCode).filter(Boolean))).slice(0, 4);
    saveStoredUniCodes(codes);

    const next = codes.length > 0 ? buildComparePath(codes).replace('/after-al/compare', '') : '';
    const current = searchParams.toString() ? `?${searchParams.toString()}` : '';
    if (next !== current) {
      if (codes.length > 0) {
        setSearchParams({ courses: codes.join(',') }, { replace: true });
      } else if (searchParams.has('courses')) {
        setSearchParams({}, { replace: true });
      }
    }
  }, [hasInitializedSelection, selectedCourses, searchParams, setSearchParams]);

  const handleRemoveCourse = (courseId: string) => {
    setSelectedCourses((prev) => prev.filter((c) => c.id !== courseId));
  };

  const handleAddCourse = (course: CourseComparisonItem) => {
    if (selectedCourses.length >= 4) return;
    const courseKey = (course.uniCode || `${course.courseName}|${course.university}`).trim().toLowerCase();
    const isAlreadySelected = selectedCourses.some(
      (c) => (c.uniCode || `${getCourseTranslation(c.courseName, t)}|${c.university}`).trim().toLowerCase() === courseKey || c.id === course.id
    );
    if (isAlreadySelected) return;

    setSelectedCourses((prev) => limitSelectedCourses([...prev, course]));
    setIsAddModalOpen(false);
    setCourseSearchQuery('');
  };

  const unselectedCourses = useMemo(() => {
    const selectedKeys = new Set(
      selectedCourses.map((c) => (c.uniCode || `${c.courseName}|${c.university}`).trim().toLowerCase())
    );
    const unselected = availableCourses.filter((c) => {
      const key = (c.uniCode || `${c.courseName}|${c.university}`).trim().toLowerCase();
      return !selectedKeys.has(key);
    });

    const rawQuery = courseSearchQuery.trim().toLowerCase();
    if (!rawQuery) return unselected;

    const tokens = rawQuery.split(/\s+/).filter(Boolean);

    // Filter and score each course for relevance
    const scoredCourses: { course: CourseComparisonItem; score: number }[] = [];

    for (const c of unselected) {
      const courseNameLower = c.courseName.toLowerCase();
      const universityLower = c.university.toLowerCase();
      const uniCodeLower = c.uniCode.toLowerCase();
      const fullText = `${courseNameLower} ${universityLower} ${uniCodeLower}`;

      // Check if all tokens match (with word-boundary support for short acronyms like 'it', 'cs')
      const matchesAllTokens = tokens.every((token) => {
        const aliasTerms = [token, ...(ALIAS_MAP[token] || [])];
        return aliasTerms.some((term) => {
          if (term.length <= 3) {
            // Word boundary match for short acronyms so 'it' doesn't match 'universITy'
            const regex = new RegExp(`(?:^|[^a-z0-9])${term}(?:$|[^a-z0-9])`, 'i');
            return regex.test(fullText);
          }
          return fullText.includes(term);
        });
      });

      if (!matchesAllTokens) continue;

      let score = 0;

      // 1. Exact course name match
      if (courseNameLower === rawQuery) {
        score += 10000;
      }

      // 2. Exact uni-code match (e.g. "026G")
      if (uniCodeLower === rawQuery) {
        score += 8000;
      } else if (uniCodeLower.startsWith(rawQuery)) {
        score += 4000;
      }

      // 3. Course name starts with full query (e.g. "Information Technology" starts with "information techno")
      if (courseNameLower.startsWith(rawQuery)) {
        score += 5000;
      }

      // 4. Course name contains full query as contiguous phrase
      if (courseNameLower.includes(rawQuery)) {
        score += 3000;
      }

      // 5. Normalized alphanumeric comparison (ignoring parentheses, hyphens, ampersands)
      const cleanName = courseNameLower.replace(/[^a-z0-9\s]/g, '');
      const cleanQuery = rawQuery.replace(/[^a-z0-9\s]/g, '');
      if (cleanName.startsWith(cleanQuery)) {
        score += 2500;
      } else if (cleanName.includes(cleanQuery)) {
        score += 1500;
      }

      // 6. Word-level matching in course name
      const courseWords = courseNameLower.split(/[^a-z0-9]+/).filter(Boolean);
      tokens.forEach((token) => {
        courseWords.forEach((word) => {
          if (word === token) {
            score += 700;
          } else if (word.startsWith(token)) {
            score += 400;
          } else if (word.includes(token) && token.length > 3) {
            score += 150;
          }
        });

        // University matches
        if (universityLower.includes(token)) {
          score += 100;
        }
      });

      // Tie breaker: cutoff score
      score += (c.cutoff || 0) * 10;

      scoredCourses.push({ course: c, score });
    }

    scoredCourses.sort((a, b) => b.score - a.score);
    return scoredCourses.map((item) => item.course);
  }, [availableCourses, selectedCourses, courseSearchQuery]);

  return (
    <AfterAlLayout
      title="Compare Courses"
      subtitle="Compare up to 4 courses side by side with handbook metadata, cutoffs, and your eligibility."
    >
      <div className="space-y-6">
        {isLoading || (hasResult && !hasInitializedSelection) ? (
          <ComparisonSkeleton columns={3} />
        ) : !hasResult ? (
          <div className="bg-[#fffdf6] rounded-3xl border border-slate-200/80 shadow-2xs p-10 md:p-14 text-center space-y-4">
            <div className="w-16 h-16 rounded-3xl bg-[#ffebac] text-(--pine) flex items-center justify-center mx-auto shadow-inner">
              <GraduationCap className="w-8 h-8" />
            </div>
            <div className="max-w-md mx-auto">
              <h2 className="text-xl font-bold text-slate-900 font-heading">
                {t('nav.myResults')}</h2>
              <p className="text-sm text-slate-500 mt-2 leading-relaxed">{t('portal.start')}</p>
            </div>
            <div className="pt-2">
              <button
                type="button"
                onClick={() => navigate('/after-al/results')}
                className="inline-flex items-center gap-2 px-6 py-3 bg-(--pine) hover:bg-(--ink) text-white rounded-2xl text-sm font-bold shadow-md shadow-(--pine)/20 transition-all cursor-pointer"
              >
                <span>{t('portal.go')}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        ) : (
          <div className="bg-[#fffdf6] rounded-3xl border border-slate-200/90 shadow-2xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[850px]">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50/60">
                    <th className="py-6 px-6 text-xs font-bold uppercase tracking-wider text-slate-900 w-52 min-w-[180px]">
                      {t('portal.attribute')}
                    </th>
                    {selectedCourses.map((course) => (
                      <th key={course.id} className="py-6 px-6 text-base font-bold text-slate-900 min-w-[220px] relative font-heading">
                        <div className="flex items-center justify-between gap-2">
                          <span className="truncate">{getCourseTranslation(formatDegreeName(course.courseName), t)}</span>
                          {selectedCourses.length > 1 && (
                            <button
                              type="button"
                              onClick={() => handleRemoveCourse(course.id)}
                              className="text-slate-400 hover:text-slate-700 p-1.5 rounded-xl hover:bg-slate-200/60 transition-colors cursor-pointer"
                              title="Remove course"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </th>
                    ))}

                    {selectedCourses.length < 4 && (
                      <th className="py-6 px-6 min-w-[180px] align-middle">
                        <button
                          type="button"
                          onClick={() => setIsAddModalOpen(true)}
                          className="py-2.5 px-4 border border-(--pine) bg-(--pine) text-white hover:bg-(--ink) rounded-xl flex items-center justify-center gap-1.5 transition-colors cursor-pointer text-sm font-bold"
                        >
                          <Plus className="w-4 h-4" />
                          <span>{t('portal.add')}</span>
                        </button>
                      </th>
                    )}
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100 text-sm">
                  {/* UNIVERSITY */}
                  <tr className="hover:bg-slate-50/40 transition-colors">
                    <td className="py-5 px-6 font-bold text-xs text-slate-800 uppercase tracking-wider">
                      {t('portal.university')}
                    </td>
                    {selectedCourses.map((course) => (
                      <td key={course.id} className="py-5 px-6 text-slate-800 font-medium">
                        {getUniversityTranslation(formatUniversityName(course.university) || course.university, t)}
                      </td>
                    ))}
                    {selectedCourses.length < 4 && <td />}
                  </tr>

                  {/* DURATION */}
                  <tr className="hover:bg-slate-50/40 transition-colors">
                    <td className="py-5 px-6 font-bold text-xs text-slate-800 uppercase tracking-wider">
                      {t('courses.duration')}
                    </td>
                    {selectedCourses.map((course) => (
                      <td key={course.id} className="py-5 px-6 text-slate-700 font-normal">
                        {course.duration || '4 years'}
                      </td>
                    ))}
                    {selectedCourses.length < 4 && <td />}
                  </tr>

                  {/* MINIMUM ELIGIBILITY */}
                  <tr className="hover:bg-slate-50/40 transition-colors">
                    <td className="py-5 px-6 font-bold text-xs text-slate-800 uppercase tracking-wider">
                      {t('portal.minimum')}
                    </td>
                    {selectedCourses.map((course) => {
                      const alPrereq = course.alPrerequisites || course.requiredGrades || '3 passes in relevant stream';

                      return (
                        <td key={course.id} className="py-5 px-6 text-slate-600 leading-relaxed font-normal">
                          <p className="text-slate-700 leading-relaxed">{alPrereq}</p>
                        </td>
                      );
                    })}
                    {selectedCourses.length < 4 && <td />}
                  </tr>

                  {/* O/L REQUIREMENT */}
                  <tr className="hover:bg-slate-50/40 transition-colors">
                    <td className="py-5 px-6 font-bold text-xs text-slate-800 uppercase tracking-wider">
                      {t('portal.ol')}
                    </td>
                    {selectedCourses.map((course) => {
                      const ol = course.olRequirementsSummary || (course.olRequirements && !course.olRequirements.toLowerCase().includes('no published') && !course.olRequirements.toLowerCase().includes('none') ? course.olRequirements : null);

                      return (
                        <td key={course.id} className="py-5 px-6">
                          {ol ? (
                            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#fff0c6] text-[#724700] border border-[#eacb76]/80">
                              {ol}
                            </span>
                          ) : (
                            <span className="text-slate-400 font-normal text-sm">{t('portal.none')}</span>
                          )}
                        </td>
                      );
                    })}
                    {selectedCourses.length < 4 && <td />}
                  </tr>

                  {/* APTITUDE TEST */}
                  <tr className="hover:bg-slate-50/40 transition-colors">
                    <td className="py-5 px-6 font-bold text-xs text-slate-800 uppercase tracking-wider">
                      {t('portal.test')}
                    </td>
                    {selectedCourses.map((course) => (
                      <td key={course.id} className="py-5 px-6">
                        {course.hasAptitudeTest ? (
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200/80">
                            <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                            {t('portal.required')}
                          </span>
                        ) : (
                          <span className="text-slate-400 font-normal text-sm">{t('portal.none')}</span>
                        )}
                      </td>
                    ))}
                    {selectedCourses.length < 4 && <td />}
                  </tr>

                  {/* PROPOSED INTAKE */}
                  <tr className="hover:bg-slate-50/40 transition-colors">
                    <td className="py-5 px-6 font-bold text-xs text-slate-800 uppercase tracking-wider">
                      {t('eligibility.intake')}
                    </td>
                    {selectedCourses.map((course) => (
                      <td key={course.id} className="py-5 px-6 text-slate-800 font-medium">
                        {course.proposedIntake != null ? course.proposedIntake : 'Not published'}
                      </td>
                    ))}
                    {selectedCourses.length < 4 && <td />}
                  </tr>

                  {/* Z-SCORE (DISTRICT) */}
                  <tr className="hover:bg-slate-50/40 transition-colors">
                    <td className="py-5 px-6 font-bold text-xs text-slate-800 uppercase tracking-wider">
                      Z-SCORE ({districtName ? districtName.toUpperCase() : 'DISTRICT'})
                    </td>
                    {selectedCourses.map((course) => (
                      <td key={course.id} className="py-5 px-6">
                        <span className="font-bold text-slate-900 text-base tabular-nums">
                          {formatCutoff(course.cutoff)}
                        </span>
                      </td>
                    ))}
                    {selectedCourses.length < 4 && <td />}
                  </tr>

                  {/* ELIGIBILITY */}
                  <tr className="hover:bg-slate-50/40 transition-colors">
                    <td className="py-5 px-6 font-bold text-xs text-slate-800 uppercase tracking-wider">
                      {t('portal.status')}
                    </td>
                    {selectedCourses.map((course) => (
                      <td key={course.id} className="py-5 px-6">
                        {course.status === 'Eligible' && (
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200/80">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                            {t('eligibility.eligibleTag')}
                          </span>
                        )}
                        {course.status === 'Needs review' && (
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200/80">
                            <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                            {t('eligibility.needsReviewLabel')}
                          </span>
                        )}
                        {course.status === 'Not eligible' && (
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200/80">
                            <XCircle className="w-3.5 h-3.5 text-rose-500" />
                            {t('eligibility.notEligibleTag')}
                          </span>
                        )}
                      </td>
                    ))}
                    {selectedCourses.length < 4 && <td />}
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        )}

        {isAddModalOpen && (
          <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-in fade-in duration-150">
            <div className="bg-[#fffdf6] rounded-3xl max-w-lg w-full p-6 space-y-4 shadow-2xl border border-slate-100">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <h3 className="text-base font-bold text-slate-900">{t('portal.select')}</h3>
                  <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                    {selectedCourses.length}/4
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={courseSearchQuery}
                  onChange={(e) => setCourseSearchQuery(e.target.value)}
                  placeholder={t('courses.searchPlaceholder')}
                  className="w-full pl-9 pr-10 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-(--pine)/20 focus:border-(--pine)"
                />
                {courseSearchQuery && (
                  <button
                    type="button"
                    onClick={() => setCourseSearchQuery('')}
                    className="absolute inset-y-0 right-0 pr-3 flex items-center text-xs text-slate-400 hover:text-slate-600 font-semibold cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <div className="max-h-72 overflow-y-auto space-y-2 pr-1 divide-y divide-slate-100">
                {unselectedCourses.length === 0 ? (
                  <p className="text-xs text-slate-400 text-center py-6">{t('portal.match')}</p>
                ) : (
                  unselectedCourses.map((c) => (
                    <div
                      key={c.id}
                      onClick={() => void handleAddCourse(c)}
                      className="pt-2 pb-2 px-3 hover:bg-slate-50 rounded-xl transition-colors cursor-pointer flex items-center justify-between gap-3"
                    >
                      <div>
                        <h4 className="text-xs font-bold text-slate-900">{c.courseName}</h4>
                        <p className="text-xs text-slate-400">
                          {getUniversityTranslation(c.university, t)} · {c.uniCode}
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <span className="text-xs tabular-nums font-bold text-slate-700">{formatCutoff(c.cutoff)}</span>
                        <div className="text-xs text-slate-400">{t('eligibility.cutoffZScore')}</div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </AfterAlLayout>
  );
};
