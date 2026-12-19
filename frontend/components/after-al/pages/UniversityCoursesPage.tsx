'use client';

import { useMemo, useState, type FC } from 'react';
import { useNavigate } from '@/lib/routerCompat';
import { useQueryClient } from '@tanstack/react-query';
import { getCourseTranslation, getUniversityTranslation, getDistrictTranslation } from '@/utils/translationHelpers';
import { useTranslation } from 'react-i18next';
import { Search, CheckCircle2, AlertTriangle, XCircle, ArrowRight, BarChart2 } from 'lucide-react';
import { AfterAlLayout } from '@/components/after-al/AfterAlLayout';
import { Skeleton, CardSkeleton } from '@/components/common/skeleton';
import { EligibilityBadge } from '@/components/common/EligibilityBadge';
import { SavedCourseButton } from '@/components/common/SavedCourseButton';
import { afterAlApiService } from '@/services/afterAlApiService';
import { useStudentEligibility } from '@/hooks/useStudentEligibility';
import { studentQueryKeys } from '@/lib/queryKeys';
import { buildComparePath, mapApiCoursesToEvaluated, type EvaluatedCourse } from '@/utils/eligibilityUtils';
import { formatDegreeName, formatUniversityName } from '@/constants/universities';

export const UniversityCoursesPage: FC = () => {
  const navigate = useNavigate();
  const { t, i18n } = useTranslation();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStatusFilter, setSelectedStatusFilter] = useState<string>('All');
  const [expandedUniId, setExpandedUniId] = useState<string | null>(null);
  const [selectedCourseInfo, setSelectedCourseInfo] = useState<{ course: EvaluatedCourse; uniName: string } | null>(
    null
  );

  const queryClient = useQueryClient();
  const { result, byUniversity, counts, hasResult, studentZ, isLoading } = useStudentEligibility();
  const [isDetailLoading, setIsDetailLoading] = useState(false);

  const openCourseDetail = async (course: EvaluatedCourse, uniName: string) => {
    setSelectedCourseInfo({ course, uniName });

    if (!result || !course.uniCode || course.uniCode.startsWith('UGC-')) {
      return;
    }

    setIsDetailLoading(true);
    try {
      const detailResponse = await queryClient.fetchQuery({
        queryKey: [...studentQueryKeys.courseDetail(course.uniCode), i18n.language],
        queryFn: () => afterAlApiService.getCourseDetail(course.uniCode),
        staleTime: 15 * 60 * 1000,
      });
      const detailed = mapApiCoursesToEvaluated(detailResponse.courses ?? [], result)[0];
      if (detailed) {
        setSelectedCourseInfo({ course: detailed, uniName });
      }
    } catch (detailError) {
      console.warn('Course detail API unavailable:', detailError);
    } finally {
      setIsDetailLoading(false);
    }
  };

  const filteredUniversities = useMemo(() => {
    return byUniversity
      .map((uni) => {
        const matchedCourses = uni.courses
          .filter((course) => {
            const matchesQuery =
              !searchQuery ||
              getCourseTranslation(course.courseName, t).toLowerCase().includes(searchQuery.toLowerCase()) ||
              getUniversityTranslation(uni.name, t).toLowerCase().includes(searchQuery.toLowerCase()) ||
              course.courseName.toLowerCase().includes(searchQuery.toLowerCase()) ||
              uni.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
              uni.code.toLowerCase().includes(searchQuery.toLowerCase());

            const matchesStatus = selectedStatusFilter === 'All' || course.status === selectedStatusFilter;

            return matchesQuery && matchesStatus;
          })
          .sort((a, b) => b.cutoff - a.cutoff || a.courseName.localeCompare(b.courseName));

        const topCutoff = matchedCourses.reduce((max, c) => Math.max(max, c.cutoff), Number.NEGATIVE_INFINITY);

        return {
          ...uni,
          courses: matchedCourses,
          eligibleCount: matchedCourses.filter((c) => c.status === 'Eligible').length,
          totalMatchedCount: matchedCourses.length,
          topCutoff,
        };
      })
      .filter((uni) => uni.totalMatchedCount > 0)
      .sort(
        (a, b) =>
          b.topCutoff - a.topCutoff ||
          b.eligibleCount - a.eligibleCount ||
          a.name.localeCompare(b.name),
      );
  }, [byUniversity, searchQuery, selectedStatusFilter, t]);

  return (
    <AfterAlLayout title={t('nav.universityCourses')} subtitle={t('courses.pageSubtitle')}>
      <div className="space-y-6">
        {isLoading ? (
          <div role="status" aria-busy="true" aria-label="Loading university courses" className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
              {Array.from({ length: 3 }, (_, i) => (
                <div key={i} className="bg-[#fffdf6] rounded-2xl p-6 border border-slate-200/90 shadow-2xs space-y-3 animate-pulse">
                  <div className="flex items-center justify-between">
                    <Skeleton className="h-3 w-20" />
                    <Skeleton className="w-10 h-10 rounded-xl" />
                  </div>
                  <Skeleton className="h-8 w-16" />
                  <Skeleton className="h-3 w-36" />
                </div>
              ))}
            </div>
            <Skeleton className="h-14 w-full rounded-2xl" />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {Array.from({ length: 4 }, (_, i) => (
                <CardSkeleton key={i} lines={4} />
              ))}
            </div>
          </div>
        ) : !hasResult ? (
          <div className="bg-[#fffdf6] rounded-3xl border border-slate-200/80 shadow-2xs p-10 md:p-14 text-center space-y-4">
            <div className="w-16 h-16 rounded-2xl flex items-center justify-center mx-auto shadow-md shadow-(--pine)/20">
              <img src="/images/after-al-logo.png" alt="PathWise Logo" className="w-16 h-16 rounded-2xl object-cover" />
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
          <>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
              <button
                type="button"
                onClick={() => setSelectedStatusFilter(selectedStatusFilter === 'Eligible' ? 'All' : 'Eligible')}
                className={`p-6 rounded-2xl border transition-all text-left cursor-pointer flex flex-col justify-between group ${
                  selectedStatusFilter === 'Eligible'
                    ? 'bg-emerald-50/90 border-emerald-500 shadow-md ring-2 ring-emerald-500/20'
                    : 'bg-[#fffdf6] border-slate-200/90 hover:border-emerald-300 hover:shadow-md'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-bold text-emerald-800 uppercase tracking-wider">{t('eligibility.eligibleTag')}</span>
                  <div className="w-10 h-10 rounded-xl bg-emerald-100 flex items-center justify-center text-emerald-600 group-hover:scale-105 transition-transform">
                    <CheckCircle2 className="w-5 h-5 stroke-[2.2]" />
                  </div>
                </div>
                <div>
                  <div className="text-3xl font-extrabold text-emerald-950 font-heading tracking-tight">
                    {counts.eligible}
                  </div>
                  <p className="text-xs text-emerald-700/80 mt-1 font-medium">{t('eligibility.coursesClearedByZScore')}</p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setSelectedStatusFilter(selectedStatusFilter === 'Needs review' ? 'All' : 'Needs review')}
                className={`p-6 rounded-2xl border transition-all text-left cursor-pointer flex flex-col justify-between group ${
                  selectedStatusFilter === 'Needs review'
                    ? 'bg-amber-50/90 border-amber-500 shadow-md ring-2 ring-amber-500/20'
                    : 'bg-[#fffdf6] border-slate-200/90 hover:border-amber-300 hover:shadow-md'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-bold text-amber-800 uppercase tracking-wider">{t('eligibility.needsAptitudeTag')}</span>
                  <div className="w-10 h-10 rounded-xl bg-amber-100 flex items-center justify-center text-amber-600 group-hover:scale-105 transition-transform">
                    <AlertTriangle className="w-5 h-5 stroke-[2.2]" />
                  </div>
                </div>
                <div>
                  <div className="text-3xl font-extrabold text-amber-950 font-heading tracking-tight">
                    {counts.needsReview}
                  </div>
                  <p className="text-xs text-amber-700/80 mt-1 font-medium">{t('eligibility.requiresAptitudeTest')}</p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setSelectedStatusFilter(selectedStatusFilter === 'Not eligible' ? 'All' : 'Not eligible')}
                className={`p-6 rounded-2xl border transition-all text-left cursor-pointer flex flex-col justify-between group ${
                  selectedStatusFilter === 'Not eligible'
                    ? 'bg-rose-50/90 border-rose-500 shadow-md ring-2 ring-rose-500/20'
                    : 'bg-[#fffdf6] border-slate-200/90 hover:border-rose-300 hover:shadow-md'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-bold text-rose-800 uppercase tracking-wider">{t('eligibility.notEligibleTag')}</span>
                  <div className="w-10 h-10 rounded-xl bg-rose-100 flex items-center justify-center text-rose-600 group-hover:scale-105 transition-transform">
                    <XCircle className="w-5 h-5 stroke-[2.2]" />
                  </div>
                </div>
                <div>
                  <div className="text-3xl font-extrabold text-rose-950 font-heading tracking-tight">
                    {counts.notEligible}
                  </div>
                  <p className="text-xs text-rose-700/80 mt-1 font-medium">{t('eligibility.zScoreBelowCutoff')}</p>
                </div>
              </button>
            </div>

            <div className="bg-[#fffdf6] p-4 md:p-5 rounded-2xl border border-slate-200/90 shadow-2xs flex flex-wrap items-center justify-between gap-3">
              <div className="relative flex-1 min-w-[240px]">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={t('courses.searchPlaceholder')}
                  className="w-full pl-9 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-(--pine)/20 focus:border-(--pine)"
                />
              </div>

              <div className="flex items-center gap-1.5 flex-wrap">
                {['All', 'Eligible', 'Needs review', 'Not eligible'].map((status) => (
                  <button
                    key={status}
                    type="button"
                    onClick={() => setSelectedStatusFilter(status)}
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                      selectedStatusFilter === status
                        ? 'bg-slate-900 text-white shadow-xs'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200/80'
                    }`}
                  >
                    {t(status === 'All' ? 'common.all' : status === 'Needs review' ? 'eligibility.needsAptitudeTag' : status === 'Eligible' ? 'eligibility.eligibleTag' : 'eligibility.notEligibleTag')}
                  </button>
                ))}
              </div>
            </div>

            {filteredUniversities.length === 0 ? (
              <div className="bg-[#fffdf6] rounded-3xl p-12 text-center border border-slate-200/80 shadow-2xs">
                <p className="text-base font-bold text-slate-800">{t('portal.match')}</p>
                <p className="text-xs text-slate-400 mt-1">{t('portal.clear')}</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {filteredUniversities.map((uni) => (
                  <div
                    key={uni.id}
                    className="bg-[#fffdf6] rounded-2xl border border-slate-200/90 shadow-2xs hover:shadow-md hover:border-(--pine)/40 transition-all p-6 md:p-7 flex flex-col justify-between space-y-4 group"
                  >
                    <div>
                      {/* Top Header */}
                      <div>
                        <div className="inline-flex items-center px-3 py-1 rounded-full bg-[#ffebac] text-(--ink) font-bold text-xs">
                          {uni.code}
                        </div>
                        <h3 className="font-extrabold text-slate-900 text-lg font-heading tracking-tight mt-2.5 group-hover:text-(--pine) transition-colors">
                          {getUniversityTranslation(formatUniversityName(uni.name), t)}
                        </h3>
                        <p className="text-xs text-slate-500 mt-1 font-medium">
                          {getDistrictTranslation(uni.location, t)} · {t('portal.count', { count: uni.eligibleCount })}
                        </p>
                      </div>

                      {/* Course List */}
                      <div className="mt-5 space-y-3.5">
                        {uni.courses.slice(0, expandedUniId === uni.id ? undefined : 3).map((course) => (
                          <div
                            key={course.id}
                            onClick={() => void openCourseDetail(course, uni.name)}
                            className="flex flex-wrap items-center justify-between gap-3 group/course cursor-pointer hover:bg-slate-50/60 -mx-2 px-2.5 py-1.5 rounded-xl transition-colors"
                          >
                            <span className="font-bold text-slate-800 text-sm min-w-0 flex-[1_1_10rem] wrap-anywhere group-hover/course:text-(--pine) transition-colors">
                              {getCourseTranslation(formatDegreeName(course.courseName), t)}
                            </span>
                            <div className="flex items-center gap-2 shrink-0">
                              {course.status === 'Eligible' && (
                                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200/80">
                                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                                  {t('eligibility.eligibleTag')}
                                </span>
                              )}
                              {course.status === 'Needs review' && (
                                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200/80">
                                  <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                                  {t('eligibility.needsAptitudeTag')}
                                </span>
                              )}
                              {course.status === 'Not eligible' && (
                                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200/80">
                                  <XCircle className="w-3.5 h-3.5 text-rose-500" />
                                  {t('eligibility.notEligibleTag')}
                                </span>
                              )}
                              <SavedCourseButton uniCode={course.uniCode} size="sm" />
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Footer */}
                    <div className="pt-4 border-t border-slate-100">
                      <button
                        type="button"
                        onClick={() => setExpandedUniId(expandedUniId === uni.id ? null : uni.id)}
                        className="text-xs font-bold text-(--pine) hover:text-(--ink) flex items-center gap-1.5 cursor-pointer group/btn"
                      >
                        <span>
                          {expandedUniId === uni.id
                            ? t('portal.fewer')
                            : uni.courses.length > 3
                            ? t('portal.viewCourses', { count: uni.courses.length })
                            : t('portal.viewAll')}
                        </span>
                        <ArrowRight className="w-3.5 h-3.5 group-hover/btn:translate-x-1 transition-transform" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}

        {selectedCourseInfo && (
          <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-in fade-in duration-150">
            <div className="bg-[#fffdf6] rounded-3xl max-w-lg w-full p-6 space-y-4 shadow-2xl border border-slate-100">
              <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-100">
                <div>
                  <span className="text-xs font-bold text-(--pine) uppercase tracking-wider">
                    {getUniversityTranslation(selectedCourseInfo.uniName, t)}
                  </span>
                  <h3 className="text-lg font-bold text-slate-900 mt-0.5">{getCourseTranslation(selectedCourseInfo.course.courseName, t)}</h3>
                </div>
                <EligibilityBadge status={selectedCourseInfo.course.status} showIcon={true} />
              </div>

              <div className="space-y-3 text-xs text-slate-600">
                {isDetailLoading && (
                  <p className="text-xs text-slate-400 italic">Refreshing course details from server...</p>
                )}

                {/* Status Assessment Breakdown */}
                {selectedCourseInfo.course.status === 'Eligible' && (
                  <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 space-y-1">
                    <div className="flex items-center gap-1.5 font-bold uppercase tracking-wider text-xs text-emerald-800">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span>Eligible for Admission Consideration</span>
                    </div>
                    <p className="text-xs text-emerald-900/90 leading-relaxed">
                      Your Z-Score ({studentZ.toFixed(4)}) is at or above the district cutoff ({selectedCourseInfo.course.cutoff.toFixed(4)}) by +{(studentZ - selectedCourseInfo.course.cutoff).toFixed(4)}. You satisfy all minimum A/L subject prerequisites and O/L criteria.
                    </p>
                  </div>
                )}

                {selectedCourseInfo.course.status === 'Needs review' && (
                  <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 space-y-1">
                    <div className="flex items-center gap-1.5 font-bold uppercase tracking-wider text-xs text-amber-800">
                      <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                      <span>Needs Aptitude / Practical Test</span>
                    </div>
                    <p className="text-xs text-amber-900/90 leading-relaxed">
                      You meet the academic cutoff Z-Score and minimum eligibility. However, admission strictly requires applying for, sitting for, and passing the university&apos;s Aptitude / Practical Test.
                    </p>
                  </div>
                )}

                {selectedCourseInfo.course.status === 'Not eligible' && (
                  <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-900 space-y-1">
                    <div className="flex items-center gap-1.5 font-bold uppercase tracking-wider text-xs text-rose-800">
                      <XCircle className="w-4 h-4 text-rose-600 shrink-0" />
                      <span>Why This Course Is Not Eligible</span>
                    </div>
                    <p className="text-xs text-rose-900/90 leading-relaxed">
                      {studentZ < selectedCourseInfo.course.cutoff
                        ? `Your Z-Score (${studentZ.toFixed(4)}) is below the required district cutoff (${selectedCourseInfo.course.cutoff.toFixed(4)}) by ${(studentZ - selectedCourseInfo.course.cutoff).toFixed(4)}.`
                        : selectedCourseInfo.course.explanation || 'Minimum A/L subject combination or G.C.E. O/L pass criteria not fulfilled.'}
                    </p>
                  </div>
                )}

                {selectedCourseInfo.course.hasAptitudeTest && (
                  <div className="p-3.5 rounded-2xl bg-amber-50/80 border border-amber-200/80 text-amber-900 space-y-1">
                    <div className="font-bold uppercase tracking-wider text-xs text-amber-700">
                      Special Admission Requirement
                    </div>
                    <p>
                      {selectedCourseInfo.course.aptitudeTestNotes ||
                        'Requires passing the UGC Aptitude Test and meeting interview criteria.'}
                    </p>
                  </div>
                )}

                {selectedCourseInfo.course.alPrerequisitesSummary && (
                  <div className="p-3 rounded-2xl bg-slate-50 border border-slate-100">
                    <span className="text-xs text-slate-400 font-bold uppercase">{t('portal.minimum')}</span>
                    <p className="text-sm text-slate-700 mt-0.5">{selectedCourseInfo.course.alPrerequisitesSummary}</p>
                  </div>
                )}

                {!selectedCourseInfo.course.alPrerequisitesSummary && selectedCourseInfo.course.prerequisitesMet && (
                  <div className="p-3 rounded-2xl bg-slate-50 border border-slate-100">
                    <span className="text-xs text-slate-400 font-bold uppercase">{t('portal.minimum')}</span>
                    <p className="text-sm text-slate-700 mt-0.5">{selectedCourseInfo.course.prerequisitesMet}</p>
                  </div>
                )}

                {selectedCourseInfo.course.olRequirementsSummary && (
                  <div className="p-3 rounded-2xl bg-slate-50 border border-slate-100">
                    <span className="text-xs text-slate-400 font-bold uppercase">{t('portal.ol')}</span>
                    <p className="text-sm text-slate-700 mt-0.5">{selectedCourseInfo.course.olRequirementsSummary}</p>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-3">
                  {(selectedCourseInfo.course.durationLabel || selectedCourseInfo.course.durationYears != null) && (
                    <div className="p-3 rounded-2xl bg-slate-50 border border-slate-100">
                      <span className="text-xs text-slate-400 font-bold uppercase">{t('courses.duration')}</span>
                      <div className="text-sm font-bold text-slate-900 mt-0.5">
                        {selectedCourseInfo.course.durationLabel ||
                          `${selectedCourseInfo.course.durationYears} years`}
                      </div>
                    </div>
                  )}
                  {selectedCourseInfo.course.proposedIntake != null && (
                    <div className="p-3 rounded-2xl bg-slate-50 border border-slate-100">
                      <span className="text-xs text-slate-400 font-bold uppercase">{t('eligibility.intake')}</span>
                      <div className="text-base font-bold text-slate-900 mt-0.5">{selectedCourseInfo.course.proposedIntake}</div>
                    </div>
                  )}
                  {selectedCourseInfo.course.mediumOfInstruction && (
                    <div className="p-3 rounded-2xl bg-slate-50 border border-slate-100 col-span-2">
                      <span className="text-xs text-slate-400 font-bold uppercase">{t('eligibility.medium')}</span>
                      <div className="text-sm font-bold text-slate-900 mt-0.5">{selectedCourseInfo.course.mediumOfInstruction}</div>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3 rounded-2xl bg-slate-50 border border-slate-100">
                    <span className="text-xs text-slate-400 font-bold uppercase">{t('eligibility.cutoffZScore')}</span>
                    <div className="text-base font-bold text-slate-900 tabular-nums mt-0.5">
                      {selectedCourseInfo.course.cutoff.toFixed(4)}
                    </div>
                  </div>
                  <div className="p-3 rounded-2xl bg-slate-50 border border-slate-100">
                    <span className="text-xs text-slate-400 font-bold uppercase">Your Z-Score</span>
                    <div className="text-base font-bold text-slate-900 tabular-nums mt-0.5">{studentZ.toFixed(4)}</div>
                  </div>
                </div>
              </div>

              <div className="pt-2 flex gap-2">
                {selectedCourseInfo.course.uniCode && !selectedCourseInfo.course.uniCode.startsWith('UGC-') && (
                  <button
                    type="button"
                    onClick={() => navigate(buildComparePath([selectedCourseInfo.course.uniCode]))}
                    className="flex-1 py-2.5 bg-(--pine) hover:bg-(--ink) text-white rounded-xl text-xs font-bold transition-all cursor-pointer inline-flex items-center justify-center gap-1.5"
                  >
                    <BarChart2 className="w-3.5 h-3.5" />
                    {t('nav.compareCourses')}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setSelectedCourseInfo(null)}
                  className="flex-1 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition-all cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </AfterAlLayout>
  );
};
