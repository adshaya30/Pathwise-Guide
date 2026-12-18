'use client';

import React, { useState, useMemo } from 'react';
import type { FC } from 'react';
import { useTranslation } from 'react-i18next';
import { useSearchParams, useNavigate, Link } from '@/lib/routerCompat';
import {
  ArrowRight,
  Target,
} from 'lucide-react';
import { AfterOlLayout } from '../AfterOlLayout';
import {
  getStreamTranslation,
  getSubjectTranslation,
  getCourseTranslation,
} from '@/utils/translationHelpers';
import {
  AcademicStreamDto,
  parseEligibilityForSubjects,
} from '@/services/afterOlApiService';
import { useAllAfterOlPathwayData } from '@/hooks/queries/useAfterOlQueries';

interface StreamPathway {
  id: string;
  name: string;
  description: string;
}

export const AlSubjectSelectionPage: FC = () => {
  const [searchParams] = useSearchParams();
  return <AlSubjectSelectionContent key={searchParams.toString()} />;
};

const AlSubjectSelectionContent: FC = () => {
  const { t } = useTranslation();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const streamParam = searchParams.get('stream') || '';
  const courseCodeParam = searchParams.get('courseCode') || '';
  const goalParam = searchParams.get('goal') || '';
  const [discoverMode] = useState(() =>
    searchParams.get('explore') === '1' ||
    (!courseCodeParam && !goalParam && (Boolean(streamParam) ||
      (typeof window !== 'undefined' && localStorage.getItem('pathwise_ol_starting_point') === 'discover')))
  );

  const { data: pathwayData, isPending } = useAllAfterOlPathwayData();
  const streams = pathwayData?.streams ?? [];
  const courses = pathwayData?.courses ?? [];
  const allSubjects = pathwayData?.subjects ?? [];
  const loading = isPending && !pathwayData;

  const [selectedStreamName, setSelectedStreamName] = useState<string>(discoverMode ? streamParam : '');
  const [selectedSubjects, setSelectedSubjects] = useState<string[]>([]);

  // Find target course: check URL search params first, then fall back to localStorage
  const targetCourse = useMemo(() => {
    if (discoverMode || !courses.length) return null;
    let lookupCode = courseCodeParam || goalParam;
    if (!lookupCode && typeof window !== 'undefined') {
      lookupCode = localStorage.getItem('pathwise_ol_selected_course_code') || '';
      if (!lookupCode) {
        lookupCode = localStorage.getItem('pathwise_ol_selected_course_name') || '';
      }
    }
    if (!lookupCode) lookupCode = '002'; // Default to Dental Surgery or first course

    return (
      courses.find(
        (c) =>
          c.code === lookupCode ||
          c.name.toLowerCase() === lookupCode.toLowerCase() ||
          c.id === lookupCode ||
          c.name.toLowerCase().includes(lookupCode.toLowerCase())
      ) ||
      courses.find((c) => c.code === '002') ||
      courses[0]
    );
  }, [courses, courseCodeParam, goalParam, discoverMode]);

  // Determine eligible streams for the selected course dynamically from database
  const pathwayStreams = useMemo<StreamPathway[]>(() => {
    if (!streams.length) return [];

    let matchingStreams: AcademicStreamDto[] = [];

    if (discoverMode) {
      matchingStreams = streams;
    } else if (targetCourse) {
      const streamName = (targetCourse.streamName || '').toLowerCase();
      const text = (targetCourse.minimumEligibility || '').toLowerCase();

      matchingStreams = streams.filter((st) => {
        const sName = st.name.toLowerCase();
        if (streamName.includes('biological') && sName.includes('biological')) return true;
        if (streamName.includes('physical') && sName.includes('physical')) return true;
        if (streamName.includes('commerce') && sName.includes('commerce')) return true;
        if (streamName.includes('arts') && sName.includes('arts')) return true;
        if (streamName.includes('engineering tech') && (sName.includes('engineering') || sName.includes('physical'))) return true;
        if (streamName.includes('biosystem') && (sName.includes('biosystems') || sName.includes('biological'))) return true;

        if (text.includes('any stream') || text.includes('approved subjects')) return true;
        if (text.includes('physical') && sName.includes('physical')) return true;
        if (text.includes('biological') && sName.includes('biological')) return true;
        if (text.includes('commerce') && sName.includes('commerce')) return true;
        if (text.includes('arts') && sName.includes('arts')) return true;
        if (text.includes('technology') && sName.includes('technology')) return true;

        return false;
      });

      if (matchingStreams.length === 0) {
        const fallback = streams.find((s) => s.name.toLowerCase().includes(streamName));
        if (fallback) matchingStreams = [fallback];
        else matchingStreams = streams;
      }
    } else if (streamParam) {
      matchingStreams = streams.filter(
        (st) =>
          st.name.toLowerCase() === streamParam.toLowerCase() ||
          st.code.toLowerCase() === streamParam.toLowerCase()
      );
    } else {
      matchingStreams = streams;
    }

    return matchingStreams.map((st) => ({
      id: st.id,
      name: st.name,
      description: st.description || '',
    }));
  }, [streams, targetCourse, streamParam, discoverMode]);

  // Find current active stream record
  const currentStreamRecord = useMemo(() => {
    if (!streams.length || !selectedStreamName) return null;
    const target = selectedStreamName.toLowerCase();
    return (
      streams.find(
        (st) =>
          st.name.toLowerCase() === target ||
          st.code.toLowerCase() === target
      ) || null
    );
  }, [streams, selectedStreamName]);

  // Available subjects for the active stream
  const streamSubjectList = useMemo(() => {
    if (!currentStreamRecord) return [];
    const subjectsFromDesc = (currentStreamRecord.description || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    if (currentStreamRecord.name.toLowerCase().includes('arts')) {
      const artsBasket = allSubjects
        .filter((sub) => sub.basketCategory === 'ARTS')
        .map((sub) => sub.name);
      return Array.from(new Set([...subjectsFromDesc, ...artsBasket]));
    }

    return subjectsFromDesc;
  }, [currentStreamRecord, allSubjects]);

  // Parse target course eligibility for mandatory vs elective
  const eligibilityBreakdown = useMemo(() => {
    if (discoverMode) {
      return {
        mandatorySubjects: [],
        electiveSubjects: streamSubjectList,
        notes: [],
        rawEligibility: '',
      };
    }
    if (!targetCourse) {
      const streamName = (currentStreamRecord?.name || '').toLowerCase();
      if (streamName.includes('physical')) {
        return {
          mandatorySubjects: ['Combined Mathematics', 'Physics'],
          electiveSubjects: streamSubjectList.filter(
            (s) => !['Combined Mathematics', 'Physics'].some((m) => s.toLowerCase().includes(m.toLowerCase()))
          ),
          notes: ['Combined Mathematics and Physics are mandatory core subjects for Physical Science.'],
          rawEligibility: 'Combined Mathematics, Physics and an approved third subject.',
        };
      }
      if (streamName.includes('biological')) {
        return {
          mandatorySubjects: ['Biology', 'Chemistry'],
          electiveSubjects: streamSubjectList.filter(
            (s) => !['Biology', 'Chemistry'].some((m) => s.toLowerCase().includes(m.toLowerCase()))
          ),
          notes: ['Biology and Chemistry are mandatory core subjects for Biological Science.'],
          rawEligibility: 'Biology, Chemistry and an approved third subject.',
        };
      }
      return {
        mandatorySubjects: [],
        electiveSubjects: streamSubjectList,
        notes: ['Select any three approved subjects from this stream.'],
        rawEligibility: 'Three approved stream subjects.',
      };
    }

    return parseEligibilityForSubjects(targetCourse.minimumEligibility, streamSubjectList);
  }, [targetCourse, currentStreamRecord, streamSubjectList, discoverMode]);

  const handleStreamChange = (streamName: string) => {
    if (currentStreamRecord?.name === streamName) return;
    setSelectedStreamName(streamName);
    setSelectedSubjects([]);
    if (typeof window !== 'undefined') {
      localStorage.setItem('pathwise_ol_selected_stream', streamName);
      localStorage.removeItem('pathwise_ol_selected_subjects');
    }
  };

  const handleClearStream = () => {
    setSelectedStreamName('');
    setSelectedSubjects([]);
    if (typeof window !== 'undefined') {
      localStorage.removeItem('pathwise_ol_selected_stream');
      localStorage.removeItem('pathwise_ol_selected_subjects');
    }
  };

  const handleToggleSubject = (subName: string) => {
    setSelectedSubjects((prev) => {
      if (discoverMode) {
        if (prev.includes(subName)) return prev.filter((subject) => subject !== subName);
        return prev.length < 3 ? [...prev, subName] : prev;
      }
      const exists = prev.some(
        (s) => s.toLowerCase() === subName.toLowerCase() || s.toLowerCase().includes(subName.toLowerCase())
      );
      if (exists) {
        return prev.filter(
          (s) => s.toLowerCase() !== subName.toLowerCase() && !s.toLowerCase().includes(subName.toLowerCase())
        );
      }
      if (prev.length >= 3) {
        return prev;
      }
      return [...prev, subName];
    });
  };

  const handleProceedToCourses = () => {
    const streamName = currentStreamRecord?.name || selectedStreamName;
    if (typeof window !== 'undefined') {
      localStorage.setItem('pathwise_ol_selected_stream', streamName);
      localStorage.setItem('pathwise_ol_selected_subjects', JSON.stringify(selectedSubjects));
      if (discoverMode) {
        // This selection is a stream exploration rather than a saved career goal.
        localStorage.removeItem('pathwise_ol_selected_course_code');
        localStorage.removeItem('pathwise_ol_selected_course_name');
      } else if (targetCourse) {
        localStorage.setItem('pathwise_ol_selected_course_code', targetCourse.code);
        localStorage.setItem('pathwise_ol_selected_course_name', targetCourse.name);
      }
    }

    const params = new URLSearchParams({ stream: streamName, subjects: selectedSubjects.join(',') });
    if (discoverMode) params.set('explore', '1');
    else params.set('courseCode', targetCourse?.code || '');
    navigate(`/before-al/course?${params.toString()}`);
  };

  const careerTitle = targetCourse ? targetCourse.name : 'Law';
  const activeStreamTitle = getStreamTranslation(currentStreamRecord?.name || selectedStreamName, t);
  const hasSelectedStream = Boolean(currentStreamRecord);

  const electiveSubjects = streamSubjectList.filter(
    (sub) =>
      !eligibilityBreakdown.mandatorySubjects.some(
        (m) => m.toLowerCase() === sub.toLowerCase() || sub.toLowerCase().includes(m.toLowerCase())
      )
  );

  return (
    <AfterOlLayout
      title={discoverMode ? t('nav.streamsAndSubjects', 'Streams & Subjects') : t('afterOl.pathways.title', 'Possible Pathways')}
      startingPointOverride={discoverMode ? 'discover' : undefined}
      subtitle={discoverMode ? undefined : t('afterOl.pathways.subtitleSelectStream', { career: getCourseTranslation(careerTitle, t), defaultValue: `Select an A/L stream to explore degree pathways and subject requirements for ${careerTitle}` })}
    >
      <div className="space-y-6 font-sans">
        {loading ? (
          <div className="py-20 flex flex-col items-center justify-center gap-3">
            <div className="w-8 h-8 border-3 border-teal-600 border-t-transparent rounded-full animate-spin" />
            <span className="text-xs font-semibold text-slate-500">{t('afterOl.common.loadingStreams', 'Loading stream pathways...')}</span>
          </div>
        ) : !hasSelectedStream ? (
          /* Show the available streams before the student makes a selection. */
          <section className="space-y-3" aria-labelledby="stream-picker-heading">
            <h2 id="stream-picker-heading" className="px-1 text-xs font-bold text-slate-500 uppercase tracking-wider">
              {t('afterOl.pathways.selectStream', 'Select A/L Stream')}
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {pathwayStreams.map((stream) => (
                <button
                  type="button"
                  key={stream.id}
                  onClick={() => handleStreamChange(stream.name)}
                  className="w-full min-h-28 md:min-h-32 text-left bg-white rounded-2xl px-6 py-6 border border-slate-200/90 hover:border-[#0D645B] hover:shadow-xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D645B] transition-all cursor-pointer flex items-center justify-between group"
                >
                  <span className="text-base font-bold text-slate-900 group-hover:text-[#0D645B] transition-colors font-heading">
                    {getStreamTranslation(stream.name, t)}
                  </span>
                  <ArrowRight className="w-4 h-4 shrink-0 text-slate-400 group-hover:text-[#0D645B] group-hover:translate-x-1 transition-all" aria-hidden="true" />
                </button>
              ))}
            </div>
          </section>
        ) : (
          /* Keep the existing stream list and subject panel after selection. */
          <div className="flex flex-col lg:flex-row items-start gap-6">
            {/* LEFT SIDE: Stream Selection List */}
            <div className="w-full lg:w-72 xl:w-80 shrink-0 space-y-3">
              <div className="flex items-center justify-between px-1">
                <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                  {t('afterOl.pathways.selectStream', 'Select A/L Stream')}
                </span>
                <button
                  type="button"
                  onClick={handleClearStream}
                  className="text-[11px] font-bold text-[#0D645B] hover:text-[#0A4E46] hover:underline cursor-pointer"
                >
                  {t('afterOl.pathways.clearSelection', 'Clear Selection')}
                </button>
              </div>

              <div className="flex flex-col gap-2.5">
                {pathwayStreams.map((stream) => {
                  const isSelected = currentStreamRecord?.id === stream.id;

                  return (
                    <button
                      type="button"
                      key={stream.id}
                      aria-pressed={isSelected}
                      onClick={() => handleStreamChange(stream.name)}
                      className={`w-full text-left p-4 rounded-2xl border transition-all duration-150 cursor-pointer select-none shadow-2xs group flex items-center justify-between ${
                        isSelected
                          ? 'bg-[#E6F5F2] border-[#0D645B] text-[#0D645B] shadow-xs ring-2 ring-[#0D645B]/20 font-bold'
                          : 'bg-white border-slate-200/90 hover:border-[#B3E5DC] hover:bg-[#E6F5F2]/60 hover:text-[#0D645B] hover:shadow-xs text-[#1E293B]'
                      }`}
                    >
                      <span className="text-[14px] font-bold tracking-tight font-heading">
                        {getStreamTranslation(stream.name, t)}
                      </span>
                      <ArrowRight
                        className={`w-4 h-4 transition-transform ${
                          isSelected
                            ? 'text-[#0D645B] translate-x-0.5 opacity-100'
                            : 'opacity-40 group-hover:opacity-100 text-[#0D645B]'
                        }`}
                      />
                    </button>
                  );
                })}
              </div>
            </div>

            {/* RIGHT SIDE: Subject Selection for Selected Stream */}
            <div className="flex-1 min-w-0 w-full bg-white border border-slate-200/90 rounded-3xl p-6 md:p-8 space-y-6 shadow-2xs">
              {/* Section Header */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="px-2.5 py-0.5 rounded-full bg-teal-800 text-white font-mono text-[11px] font-bold">
                      {activeStreamTitle}
                    </span>
                  </div>
                  <h3 className="text-xl md:text-2xl font-extrabold text-slate-900 font-heading">
                    {t('afterOl.pathways.subjectsFor', { career: discoverMode ? activeStreamTitle : getCourseTranslation(careerTitle, t), defaultValue: `Subjects for ${discoverMode ? activeStreamTitle : careerTitle}` })}
                  </h3>
                </div>

                {/* Counter & Status */}
                <div className="flex items-center gap-3">
                  <div
                    className={`px-3 py-1 rounded-full font-mono text-xs font-bold ${
                      selectedSubjects.length === 3
                        ? 'bg-teal-700 text-white'
                        : 'bg-slate-200 text-slate-700'
                    }`}
                  >
                    {selectedSubjects.length}/3
                  </div>
                </div>
              </div>

              {/* Mandatory Subjects (if required by UGC regulations) */}
              {eligibilityBreakdown.mandatorySubjects.length > 0 && (
                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded-md bg-emerald-100 text-emerald-800 font-mono text-[10px] font-bold">
                      {t('afterOl.pathways.mandatorySubjects', 'MANDATORY SUBJECTS')}
                    </span>
                    <span className="text-xs text-slate-500 font-medium">
                      {t('afterOl.pathways.mandatoryDesc', { career: getCourseTranslation(careerTitle, t), defaultValue: `Required for ${careerTitle} under UGC regulations` })}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
                    {eligibilityBreakdown.mandatorySubjects.map((subName) => {
                      const isSelected = selectedSubjects.some(
                        (s) => s.toLowerCase() === subName.toLowerCase() || s.toLowerCase().includes(subName.toLowerCase())
                      );

                      return (
                        <button
                          type="button"
                          key={subName}
                          aria-pressed={isSelected}
                          onClick={() => handleToggleSubject(subName)}
                          className={`h-24 p-4 flex flex-col items-start justify-center text-left rounded-2xl border transition-all cursor-pointer select-none ${
                            isSelected
                              ? 'border-emerald-600 bg-emerald-50/50 ring-2 ring-emerald-500/20 shadow-xs'
                              : 'border-slate-200 bg-white hover:border-emerald-400'
                          }`}
                        >
                          <span className="px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 font-mono text-[10px] font-bold inline-block mb-1.5">
                            {t('afterOl.pathways.mandatory', 'MANDATORY')}
                          </span>
                          <span className="text-sm font-extrabold text-slate-900">
                            {getSubjectTranslation(subName, t)}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Stream Subjects / Electives */}
              {electiveSubjects.length > 0 && (
                <div className="space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
                    {electiveSubjects.map((subName) => {
                      const isSelected = selectedSubjects.includes(subName);

                      return (
                        <button
                          type="button"
                          key={subName}
                          aria-pressed={isSelected}
                          onClick={() => handleToggleSubject(subName)}
                          className={`h-24 p-4 flex flex-col items-start justify-center text-left rounded-2xl border transition-all cursor-pointer select-none ${
                            isSelected
                              ? 'border-[#0D645B] bg-teal-50/40 ring-2 ring-[#0D645B]/20 shadow-xs'
                              : 'border-slate-200 bg-white hover:border-slate-300'
                          }`}
                        >
                          <span className="text-sm font-extrabold text-slate-900">
                            {getSubjectTranslation(subName, t)}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Bottom actions appear after a stream is selected. */}
        {!loading && hasSelectedStream && (
        <div className="pt-6 border-t border-slate-200/80 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <div className="flex items-center gap-2">
            <span className="font-medium">{discoverMode ? t('afterOl.pathways.selectStream', 'Select A/L Stream') : t('afterOl.pathways.selectedGoal', 'Selected goal:')}</span>
            <span className="font-bold text-slate-800 bg-slate-100 px-2.5 py-1 rounded-lg">
              {discoverMode ? activeStreamTitle : getCourseTranslation(careerTitle, t)}
            </span>
          </div>

          <div className="flex items-center gap-3">
            {!discoverMode && <Link
              to="/before-al/career"
              className="inline-flex items-center gap-1.5 font-bold text-slate-600 hover:text-[#0D645B] transition-colors"
            >
              <Target className="w-3.5 h-3.5" />
              <span>{t('afterOl.pathways.chooseDifferentGoal', 'Choose a different career goal')}</span>
            </Link>}

            {hasSelectedStream && (
              <button
                type="button"
                onClick={handleProceedToCourses}
                disabled={selectedSubjects.length < 3}
                className="px-5 py-2.5 rounded-xl bg-[#0D645B] hover:bg-[#094741] text-white text-xs font-bold shadow-xs hover:shadow-md transition-all flex items-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <span>{t('afterOl.pathways.viewCoursesInDegrees', 'View Courses in Courses & Degrees')}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
        )}
      </div>
    </AfterOlLayout>
  );
};
