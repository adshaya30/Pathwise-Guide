'use client';

import React, { useState, useEffect, useMemo } from 'react';
import type { FC } from 'react';
import { useTranslation } from 'react-i18next';
import {
  X,
  GraduationCap,
  Clock,
  Globe2,
  Users,
  CheckCircle2,
  AlertTriangle,
  BookOpen,
  Award,
  Building2,
  FileText,
  Bookmark,
} from 'lucide-react';
import { getCourseTranslation, getUniversityTranslation } from '@/utils/translationHelpers';
import type {
  AcademicCourseDto,
  AcademicUniCodeDto,
  AcademicOlRequirementDto,
} from '@/services/afterOlApiService';
import { afterAlApiService, type AlResultResponse } from '@/services/afterAlApiService';
import { parseDegreeProgrammes, checkIsOlMatched } from '@/utils/eligibilityUtils';
import { SavedCourseButton } from '@/components/common/SavedCourseButton';
import { useSavedCourses } from '@/context/SavedCoursesContext';

interface CourseHandbookModalProps {
  isOpen: boolean;
  onClose: () => void;
  course: AcademicCourseDto | null;
  uniCodes?: AcademicUniCodeDto[];
  olRequirement?: AcademicOlRequirementDto | null;
}

export const CourseHandbookModal: FC<CourseHandbookModalProps> = ({
  isOpen,
  onClose,
  course,
  uniCodes = [],
  olRequirement,
}) => {
  const { t } = useTranslation();
  const [studentResult, setStudentResult] = useState<AlResultResponse | null>(null);

  useEffect(() => {
    if (isOpen) {
      afterAlApiService.getLatestResults().then((res) => setStudentResult(res)).catch(() => setStudentResult(null));
    }
  }, [isOpen]);

  if (!isOpen || !course) return null;

  // Filter Uni-codes for this course
  const courseUniCodes = uniCodes.filter((u) => {
    if (u.courseId && u.courseId === course.id) return true;
    if (u.code && course.code && u.code.startsWith(course.code)) return true;
    if (u.courseName && course.name && u.courseName.toLowerCase() === course.name.toLowerCase()) return true;
    return false;
  });

  const hasAptitudeTest = courseUniCodes.some((u) => u.aptitudeTest) ||
    /aptitude test/i.test(course.minimumEligibility);

  // Compute Medium
  const isArts = course.streamName?.toLowerCase().includes('arts');
  const medium = isArts ? 'English / Sinhala / Tamil' : 'English';

  // Compute duration
  const durationText = course.durationYears
    ? `${course.durationYears} Years (${course.durationYears >= 4 ? 'Honours Degree' : 'General Degree'})`
    : courseUniCodes[0]?.duration || '4 Years';

  const degreeTitle = course.degreeTitle || courseUniCodes[0]?.degreeProgram || course.name;
  const degreeInfo = parseDegreeProgrammes(degreeTitle);
  const isOlMatched = checkIsOlMatched(studentResult, olRequirement);

  const { isSaved, toggle } = useSavedCourses();
  const primaryCode = courseUniCodes[0]?.code || course.code || '';
  const isCourseSaved = Boolean(
    (course.code && isSaved(course.code)) ||
    (primaryCode && isSaved(primaryCode)) ||
    courseUniCodes.some((u) => isSaved(u.code))
  );

  const handleToggleSaveCourse = async () => {
    const targetCode = primaryCode || course.code;
    if (!targetCode) return;
    await toggle(targetCode);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 md:p-6 bg-slate-900/60 backdrop-blur-xs transition-opacity overflow-y-auto font-sans"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-4xl bg-white rounded-3xl shadow-2xl border border-slate-200/90 overflow-hidden my-auto max-h-[92vh] flex flex-col animate-in fade-in zoom-in-95 duration-200 font-sans"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Header Banner */}
        <div className="bg-gradient-to-r from-[#0D645B] via-[#107066] to-[#1b497d] text-white px-6 sm:px-8 py-6 relative">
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

            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-xl text-white/80 hover:text-white hover:bg-white/15 transition-colors cursor-pointer"
              aria-label="Close modal"
            >
              <X className="w-5 h-5" />
            </button>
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
            {getCourseTranslation(course.name, t)}
          </h2>
        </div>

        {/* Modal Scrollable Body */}
        <div className="flex-1 overflow-y-auto px-6 sm:px-8 py-6 space-y-6 text-slate-800 font-sans">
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
                {course.totalIntake ? `${course.totalIntake.toLocaleString()} ${t('afterOl.universities.seats', 'Seats')}` : 'N/A'}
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

          {/* Section: Official G.C.E. A/L Minimum Eligibility */}
          <div className="border border-slate-200 rounded-2xl p-5 bg-white shadow-2xs font-sans">
            <div className="flex items-center gap-2 mb-2 text-[#0D645B] font-bold text-sm uppercase tracking-wider font-sans">
              <BookOpen className="w-4 h-4" />
              {t('afterOl.universities.minimumEligibility', 'OFFICIAL UGC G.C.E. (A/L) MINIMUM ELIGIBILITY')}
            </div>
            <p className="text-slate-800 text-sm leading-relaxed whitespace-pre-line bg-slate-50 p-4 rounded-xl border border-slate-200/60 font-sans font-normal">
              &ldquo;{course.minimumEligibility || 'No specific subject requirements listed in UGC handbook.'}&rdquo;
            </p>
          </div>

          {/* Section: G.C.E. O/L Special Requirements */}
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

            {olRequirement ? (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/70">
                  <div className="text-[11px] font-semibold text-slate-500 uppercase">{t('subjects.Mathematics', 'Mathematics')}</div>
                  <div className="text-base font-extrabold text-slate-900 mt-0.5">
                    {olRequirement.mathematics ? `Pass Grade ${olRequirement.mathematics}` : 'Standard Pass'}
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/70">
                  <div className="text-[11px] font-semibold text-slate-500 uppercase">{t('subjects.English', 'English Language')}</div>
                  <div className="text-base font-extrabold text-slate-900 mt-0.5">
                    {olRequirement.english ? `Pass Grade ${olRequirement.english}` : 'Standard Pass'}
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/70">
                  <div className="text-[11px] font-semibold text-slate-500 uppercase">{t('subjects.Science', 'Science')}</div>
                  <div className="text-base font-extrabold text-slate-900 mt-0.5">
                    {olRequirement.science ? `Pass Grade ${olRequirement.science}` : 'Standard Pass'}
                  </div>
                </div>

                {olRequirement.notes && (
                  <div className="sm:col-span-3 text-xs text-slate-600 bg-amber-50/50 p-3 rounded-xl border border-amber-200/60">
                    <span className="font-semibold text-amber-900">Notes: </span>
                    {olRequirement.notes}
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

        {/* Modal Footer */}
        <div className="px-6 sm:px-8 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between">
          <div className="text-xs text-slate-500 font-medium hidden sm:block">
            {t('afterOl.universities.sourceNote', 'Source: Official University Grants Commission (UGC) Sri Lanka Admissions Handbook')}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="ml-auto px-5 py-2.5 rounded-xl bg-[#0D645B] hover:bg-[#094741] text-white font-bold text-xs shadow-2xs transition-all cursor-pointer"
          >
            {t('afterOl.universities.closeDetails', 'Close Details')}
          </button>
        </div>
      </div>
    </div>
  );
};
