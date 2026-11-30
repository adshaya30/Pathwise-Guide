'use client';

import React, { useState, useMemo, useEffect } from 'react';
import type { FC } from 'react';
import { useTranslation } from 'react-i18next';
import { useSearchParams, Link } from '@/lib/routerCompat';
import {
  GraduationCap,
  Clock,
  Globe2,
  Users,
  CheckCircle2,
  AlertTriangle,
  BookOpen,
  Building2,
  FileText,
  ArrowLeft,
  X,
  Bookmark,
} from 'lucide-react';
import { AfterOlLayout } from '../AfterOlLayout';
import { getUniversityTranslation, getCourseTranslation } from '@/utils/translationHelpers';
import {
  afterOlApiService,
  AcademicUniCodeDto,
  AcademicCourseDto,
  AcademicOlRequirementDto,
} from '@/services/afterOlApiService';
import {
  useAcademicCourses,
  useAcademicUniCodes,
  useAcademicOlRequirements,
} from '@/hooks/queries/useAfterOlQueries';
import { useStudentLatestResults } from '@/hooks/queries/useAfterAlQueries';
import { afterAlApiService, type AlResultResponse } from '@/services/afterAlApiService';
import { parseDegreeProgrammes, checkIsOlMatched } from '@/utils/eligibilityUtils';
import { SavedCourseButton } from '@/components/common/SavedCourseButton';
import { useSavedCourses } from '@/context/SavedCoursesContext';

export const AlUniversitiesPage: FC = () => {
  const { t } = useTranslation();
  const [searchParams] = useSearchParams();
  const courseCodeParam = searchParams.get('courseCode') || '';

  const { data: coursesData, isPending: isCoursesPending } = useAcademicCourses();
  const { data: uniCodesData, isPending: isUniPending } = useAcademicUniCodes();
  const { data: olReqData, isPending: isOlPending } = useAcademicOlRequirements();
  const { data: latestResData } = useStudentLatestResults();

  const courses = coursesData ?? [];
  const uniCodes = uniCodesData ?? [];
  const olRequirements = olReqData ?? [];
  const studentResult = latestResData ?? null;

  const loading = (isCoursesPending && !coursesData) || (isUniPending && !uniCodesData);

  const [selectedCourseCode, setSelectedCourseCode] = useState<string>('001');

  useEffect(() => {
    let initialCode = courseCodeParam;
    if (!initialCode && typeof window !== 'undefined') {
      initialCode = localStorage.getItem('pathwise_ol_selected_course_code') || '';
    }
    if (!initialCode) initialCode = '001';
    setSelectedCourseCode(initialCode);
  }, [courseCodeParam]);

  // Current selected course
  const currentCourse = useMemo(() => {
    if (!courses.length) return null;
    return courses.find((c) => c.code === selectedCourseCode) || courses[0];
  }, [courses, selectedCourseCode]);

  // Filter Uni-codes for this course
  const courseUniCodes = useMemo(() => {
    if (!currentCourse || !uniCodes.length) return [];
    return uniCodes.filter((u) => {
      if (u.courseId && u.courseId === currentCourse.id) return true;
      if (u.code && currentCourse.code && u.code.startsWith(currentCourse.code)) return true;
      if (u.courseName && currentCourse.name && u.courseName.toLowerCase() === currentCourse.name.toLowerCase()) return true;
      return false;
    });
  }, [currentCourse, uniCodes]);

  // Check aptitude test
  const hasAptitudeTest = useMemo(() => {
    if (!currentCourse) return false;
    return (
      courseUniCodes.some((u) => u.aptitudeTest) ||
      /aptitude test/i.test(currentCourse.minimumEligibility)
    );
  }, [currentCourse, courseUniCodes]);

  // Special O/L requirement for this course
  const activeOlRequirement = useMemo(() => {
    if (!currentCourse || !olRequirements.length) return null;
    return (
      olRequirements.find(
        (ol) =>
          ol.courseOfStudy?.toLowerCase() === currentCourse.name?.toLowerCase() ||
          (ol.uniCodes && ol.uniCodes.includes(currentCourse.code))
      ) || null
    );
  }, [currentCourse, olRequirements]);

  const isArts = (currentCourse?.streamName || '').toLowerCase().includes('arts');
  const medium = isArts ? 'English / Sinhala / Tamil' : 'English';
  const durationText = currentCourse?.durationYears
    ? `${currentCourse.durationYears} Years (${currentCourse.durationYears >= 4 ? 'Honours Degree' : 'General Degree'})`
    : courseUniCodes[0]?.duration || '4 Years';
  const degreeTitle = currentCourse?.degreeTitle || courseUniCodes[0]?.degreeProgram || currentCourse?.name || '';
  const degreeInfo = useMemo(() => parseDegreeProgrammes(degreeTitle), [degreeTitle]);
  const isOlMatched = useMemo(
    () => checkIsOlMatched(studentResult, activeOlRequirement),
    [studentResult, activeOlRequirement]
  );

  const { isSaved, toggle } = useSavedCourses();
  const primaryCode = courseUniCodes[0]?.code || currentCourse?.code || '';
  const isCourseSaved = Boolean(
    (currentCourse?.code && isSaved(currentCourse.code)) ||
    (primaryCode && isSaved(primaryCode)) ||
    courseUniCodes.some((u) => isSaved(u.code))
  );

  const handleToggleSaveCourse = async () => {
    if (!currentCourse) return;
    const targetCode = primaryCode || currentCourse.code;
    if (!targetCode) return;
    await toggle(targetCode);
  };

  return (
    <AfterOlLayout
      title={t('afterOl.universities.title', 'University Offerings & UGC Handbook')}
      subtitle={t('afterOl.universities.subtitle', 'Detailed state university offerings, campus intake capacities, and UGC admissions criteria for each degree programme.')}
    >
      <div className="space-y-6 font-sans">
        {/* Top Control Bar: Back Link */}
        <div className="flex items-center justify-end">
          <Link
            to="/after-ol/study-options"
            className="text-xs font-bold text-teal-800 hover:text-teal-950 flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>{t('afterOl.common.backToCourses', 'Back to Courses')}</span>
          </Link>
        </div>

        {/* Loading Spinner */}
        {loading || !currentCourse ? (
          <div className="py-20 flex flex-col items-center justify-center gap-3">
            <div className="w-8 h-8 border-3 border-teal-600 border-t-transparent rounded-full animate-spin" />
            <span className="text-xs font-semibold text-slate-500">{t('afterOl.common.loadingHandbook', 'Loading university handbook specifications...')}</span>
          </div>
        ) : (
          /* Exact Details View from User Screenshot */
          <div className="bg-white rounded-3xl shadow-md border border-slate-200/90 overflow-hidden">
            {/* Top Header Banner (Screenshot Design) */}
            <div className="bg-gradient-to-r from-[#0D645B] via-[#107066] to-[#1b497d] text-white px-6 sm:px-8 py-6 relative">
              {/* Action Buttons: Save Course & Close */}
              <div className="absolute top-5 right-5 flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleToggleSaveCourse}
                  aria-label={isCourseSaved ? 'Remove from saved courses' : 'Save course'}
                  title={isCourseSaved ? 'Course Bookmarked' : 'Save this Course'}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold transition-all cursor-pointer shadow-xs ${
                    isCourseSaved
                      ? 'bg-[#1b497d] text-white border-[#1b497d] shadow-sm'
                      : 'bg-white/15 hover:bg-white/25 text-white border-white/25'
                  }`}
                >
                  <Bookmark className={`w-3.5 h-3.5 ${isCourseSaved ? 'fill-current text-white' : ''}`} />
                  <span>{isCourseSaved ? t('afterOl.common.saved', 'Saved') : t('afterOl.common.saveCourse', 'Save Course')}</span>
                </button>

                <Link
                  to="/after-ol/study-options"
                  className="p-1.5 rounded-xl text-white/80 hover:text-white hover:bg-white/15 transition-colors"
                  aria-label="Back to Courses"
                  title="Back to Courses"
                >
                  <X className="w-5 h-5" />
                </Link>
              </div>

              {(isOlMatched || hasAptitudeTest) && (
                <div className="flex flex-wrap items-center gap-2 mb-3 pr-10">
                  {isOlMatched && (
                    <span className="px-3 py-1 rounded-lg bg-emerald-400/25 text-emerald-100 text-xs font-semibold border border-emerald-300/40 flex items-center gap-1.5 font-sans">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-300" /> {t('afterOl.universities.olMatched', 'O/L Requirements Matched')}
                    </span>
                  )}
                  {hasAptitudeTest && (
                    <span className="px-3 py-1 rounded-lg bg-amber-400/25 text-amber-100 text-xs font-semibold border border-amber-300/40 flex items-center gap-1.5 font-sans">
                      <AlertTriangle className="w-3.5 h-3.5 text-amber-300" /> {t('afterOl.universities.aptitudeTest', 'Aptitude Test Required')}
                    </span>
                  )}
                </div>
              )}

              <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight font-sans">
                {getCourseTranslation(currentCourse.name, t)}
              </h2>
            </div>

            {/* Scrollable / Stacked Body */}
            <div className="p-6 sm:p-8 space-y-6 font-sans">
              {/* Key Specs Grid (3 Cards - Duration, Medium, Intake) */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4 font-sans">
                <div className="p-4 bg-slate-50 border border-slate-200/80 rounded-2xl font-sans">
                  <div className="flex items-center gap-2 text-slate-500 text-xs font-semibold uppercase tracking-wider mb-1 font-sans">
                    <Clock className="w-4 h-4 text-[#0D645B]" />
                    {t('afterOl.universities.duration', 'DURATION')}
                  </div>
                  <div className="text-sm font-bold text-slate-900 font-sans">
                    {durationText}
                  </div>
                </div>

                <div className="p-4 bg-slate-50 border border-slate-200/80 rounded-2xl font-sans">
                  <div className="flex items-center gap-2 text-slate-500 text-xs font-semibold uppercase tracking-wider mb-1 font-sans">
                    <Globe2 className="w-4 h-4 text-[#0D645B]" />
                    {t('afterOl.universities.medium', 'MEDIUM')}
                  </div>
                  <div className="text-sm font-bold text-slate-900 font-sans">
                    {medium}
                  </div>
                </div>

                <div className="p-4 bg-slate-50 border border-slate-200/80 rounded-2xl font-sans">
                  <div className="flex items-center gap-2 text-slate-500 text-xs font-semibold uppercase tracking-wider mb-1 font-sans">
                    <Users className="w-4 h-4 text-[#0D645B]" />
                    {t('afterOl.universities.intake', 'TOTAL NATIONAL INTAKE')}
                  </div>
                  <div className="text-base font-extrabold text-[#0D645B] font-sans">
                    {currentCourse.totalIntake ? `${currentCourse.totalIntake.toLocaleString()} ${t('afterOl.universities.seats', 'Seats')}` : 'UGC Quota'}
                  </div>
                </div>
              </div>

              {/* Aptitude Test Notice Banner (Only shown if aptitude test required) */}
              {hasAptitudeTest && (
                <div className="flex items-start gap-3 p-4 rounded-2xl bg-amber-50/80 border border-amber-200 text-amber-900 text-xs sm:text-sm font-sans">
                  <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold">Aptitude / Practical Test Required: </span>
                    Candidates who satisfy the minimum entry requirements must also sit and obtain a pass grade in the practical or aptitude test conducted by the respective universities before admission consideration.
                  </div>
                </div>
              )}

              {/* Section: Official Degree Programmes Offered (Minimum Eligibility Box Format) */}
              <div className="border border-slate-200 rounded-2xl p-5 bg-white shadow-2xs font-sans">
                <div className="flex items-center gap-2 mb-2 text-[#0D645B] font-bold text-sm uppercase tracking-wider font-sans">
                  <GraduationCap className="w-4 h-4" />
                  {t('afterOl.universities.degreesOffered', 'DEGREE PROGRAMMES OFFERED')}
                </div>
                <div className="bg-slate-50 p-4 rounded-xl border border-slate-200/60 font-sans">
                  <ul className="space-y-1.5 font-sans">
                    {degreeInfo.programmes.map((prog, idx) => (
                      <li key={idx} className="flex items-start gap-2 text-sm font-bold text-slate-900">
                        <span className="text-[#0D645B] font-bold leading-relaxed">•</span>
                        <span>{prog}</span>
                      </li>
                    ))}
                  </ul>
                  {degreeInfo.note && (
                    <p className="text-xs text-slate-500 pt-2 font-normal border-t border-slate-200/60 mt-2 font-sans">
                      <span className="font-semibold text-slate-700">Specialisation: </span>
                      {degreeInfo.note}
                    </p>
                  )}
                </div>
              </div>

              {/* Section: Official G.C.E. (A/L) Minimum Eligibility */}
              <div className="border border-slate-200 rounded-2xl p-5 bg-white shadow-2xs font-sans">
                <div className="flex items-center gap-2 mb-2 text-[#0D645B] font-bold text-sm uppercase tracking-wider font-sans">
                  <BookOpen className="w-4 h-4" />
                  {t('afterOl.universities.minimumEligibility', 'OFFICIAL UGC G.C.E. (A/L) MINIMUM ELIGIBILITY')}
                </div>
                <p className="text-slate-800 text-sm leading-relaxed whitespace-pre-line bg-slate-50 p-4 rounded-xl border border-slate-200/60 font-sans font-normal">
                  &ldquo;{currentCourse.minimumEligibility || 'No specific subject requirements listed in UGC handbook.'}&rdquo;
                </p>
              </div>

              {/* Section: G.C.E. (O/L) Requirements & Special Criteria */}
              <div className="border border-slate-200 rounded-2xl p-5 bg-white shadow-2xs font-sans">
                <div className="flex items-center gap-2 mb-3 text-slate-800 font-bold text-sm uppercase tracking-wider font-sans">
                  <FileText className="w-4 h-4 text-[#1b497d]" />
                  {t('afterOl.universities.specialCriteria', 'G.C.E. (O/L) Requirements & Special Criteria')}
                </div>

                {isOlMatched && (
                  <div className="flex items-center gap-2 p-3 bg-emerald-50 border border-emerald-200/80 rounded-xl text-emerald-800 text-xs sm:text-sm font-semibold mb-3 font-sans">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>O/L Requirements Matched: Your entered G.C.E. (O/L) results satisfy the entry criteria for this degree programme.</span>
                  </div>
                )}

                {activeOlRequirement ? (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/70">
                      <div className="text-[11px] font-semibold text-slate-500 uppercase">{t('subjects.Mathematics', 'Mathematics')}</div>
                      <div className="text-base font-extrabold text-slate-900 mt-0.5">
                        {activeOlRequirement.mathematics ? `Pass Grade ${activeOlRequirement.mathematics}` : 'Standard Pass'}
                      </div>
                    </div>

                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/70">
                      <div className="text-[11px] font-semibold text-slate-500 uppercase">{t('subjects.English', 'English Language')}</div>
                      <div className="text-base font-extrabold text-slate-900 mt-0.5">
                        {activeOlRequirement.english ? `Pass Grade ${activeOlRequirement.english}` : 'Standard Pass'}
                      </div>
                    </div>

                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/70">
                      <div className="text-[11px] font-semibold text-slate-500 uppercase">{t('subjects.Science', 'Science')}</div>
                      <div className="text-base font-extrabold text-slate-900 mt-0.5">
                        {activeOlRequirement.science ? `Pass Grade ${activeOlRequirement.science}` : 'Standard Pass'}
                      </div>
                    </div>

                    {activeOlRequirement.notes && (
                      <div className="sm:col-span-3 text-xs text-slate-600 bg-amber-50/50 p-3 rounded-xl border border-amber-200/60">
                        <span className="font-semibold text-amber-900">Notes: </span>
                        {activeOlRequirement.notes}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="text-xs text-slate-600 bg-slate-50 p-3.5 rounded-xl border border-slate-200/60">
                    Candidates must have passed at least six subjects with at least three credit passes including Mathematics and Sinhala/Tamil/English at the G.C.E. (O/L) examination in not more than two sittings.
                  </div>
                )}
              </div>

              {/* Section: Participating Universities & Intakes */}
              <div className="border border-slate-200 rounded-2xl p-5 bg-white shadow-2xs">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2 text-slate-800 font-bold text-sm uppercase tracking-wider">
                    <Building2 className="w-4 h-4 text-[#0D645B]" />
                    {t('afterOl.universities.participating', 'Participating State Universities & Intakes')}
                  </div>
                  <span className="text-xs font-semibold text-slate-500">
                    {courseUniCodes.length} Campus{courseUniCodes.length === 1 ? '' : 'es'}
                  </span>
                </div>

                {courseUniCodes.length > 0 ? (
                  <div className="overflow-x-auto rounded-xl border border-slate-200">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="bg-slate-100/80 text-slate-700 font-semibold border-b border-slate-200">
                          <th className="py-2.5 px-3 font-mono">{t('afterOl.universities.uniCode', 'Uni-Code')}</th>
                          <th className="py-2.5 px-3">{t('afterOl.universities.uniCampus', 'University Campus')}</th>
                          <th className="py-2.5 px-3">{t('afterOl.universities.offeredProgram', 'Offered Degree Program')}</th>
                          <th className="py-2.5 px-3 text-right">{t('afterOl.universities.intakeCol', 'Intake')}</th>
                          <th className="py-2.5 px-3 text-center w-12">{t('afterOl.universities.saveCol', 'Save')}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {courseUniCodes.map((uni) => {
                          const degreeList = (uni.degreeProgram || '')
                            .split(/[;\n\r]+/)
                            .map((p) => p.trim())
                            .filter(Boolean);

                          return (
                            <tr key={uni.id || uni.code} className="hover:bg-slate-50/80 transition-colors">
                              <td className="py-2.5 px-3 font-mono font-bold text-teal-800 align-top">{uni.code}</td>
                              <td className="py-2.5 px-3 font-semibold text-slate-900 align-top whitespace-nowrap">{getUniversityTranslation(uni.universityName, t)}</td>
                              <td className="py-2.5 px-3 text-slate-700 align-top">
                                {degreeList.length > 1 ? (
                                  <ul className="space-y-1.5 list-none p-0 m-0">
                                    {degreeList.map((deg, idx) => (
                                      <li key={idx} className="flex items-start gap-1.5 leading-snug">
                                        <span className="text-[#0D645B] font-bold mt-0.5 select-none text-[11px] flex-shrink-0">•</span>
                                        <span className="text-slate-700">{deg}</span>
                                      </li>
                                    ))}
                                  </ul>
                                ) : (
                                  <span className="text-slate-700 leading-snug">{degreeList[0] || uni.degreeProgram || '—'}</span>
                                )}
                              </td>
                              <td className="py-2.5 px-3 text-right font-extrabold text-[#0D645B] align-top whitespace-nowrap">
                                {uni.intake || '—'}
                              </td>
                              <td className="py-2.5 px-3 text-center align-top">
                                <SavedCourseButton uniCode={uni.code} size="sm" />
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                      <tfoot>
                        <tr className="bg-slate-50 text-slate-900 font-bold border-t border-slate-200">
                          <td colSpan={3} className="py-2.5 px-3 text-right text-xs uppercase tracking-wider">
                            {t('afterOl.universities.totalSummed', 'Total Summed Campus Intake:')}
                          </td>
                          <td className="py-2.5 px-3 text-right font-black text-[#0D645B]">
                            {courseUniCodes.reduce((sum, u) => sum + (u.intake || 0), 0).toLocaleString()}
                          </td>
                          <td className="py-2.5 px-3" />
                        </tr>
                      </tfoot>
                    </table>
                  </div>
                ) : (
                  <p className="text-xs text-slate-500 italic bg-slate-50 p-3 rounded-xl">
                    University-specific intake quotas are published annually in Section 3 of the UGC Handbook.
                  </p>
                )}
              </div>
            </div>

            {/* Bottom Footer Source Note & Close Details Button (Screenshot Design) */}
            <div className="px-6 sm:px-8 py-4 bg-slate-50 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500 font-medium">
              <span>{t('afterOl.universities.sourceNote', 'Source: Official University Grants Commission (UGC) Sri Lanka Admissions Handbook')}</span>
              <Link
                to="/after-ol/study-options"
                className="px-6 py-2.5 rounded-xl bg-[#0D645B] hover:bg-[#094741] text-white text-xs font-bold transition-all shadow-xs cursor-pointer inline-flex items-center gap-1.5"
              >
                {t('afterOl.universities.closeDetails', 'Close Details')}
              </Link>
            </div>
          </div>
        )}
      </div>
    </AfterOlLayout>
  );
};
