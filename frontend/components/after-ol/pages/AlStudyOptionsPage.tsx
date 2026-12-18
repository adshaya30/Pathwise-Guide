'use client';

import React, { useState, useMemo, useEffect } from 'react';
import type { FC } from 'react';
import { useTranslation } from 'react-i18next';
import { useSearchParams, useNavigate } from '@/lib/routerCompat';
import {
  Search,
  ArrowRight,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { AfterOlLayout } from '../AfterOlLayout';
import { getCourseTranslation } from '@/utils/translationHelpers';
import {
  afterOlApiService,
  AcademicCourseDto,
} from '@/services/afterOlApiService';
import { useAcademicCourses } from '@/hooks/queries/useAfterOlQueries';

export const AlStudyOptionsPage: FC = () => {
  const { t } = useTranslation();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const streamParam = searchParams.get('stream') || '';
  const courseCodeParam = searchParams.get('courseCode') || '';
  const isWhatIf = searchParams.get('explore') === '1';

  const { data: coursesData, isPending } = useAcademicCourses();
  const courses = coursesData ?? [];
  const loading = isPending && !coursesData;

  const [activeStream, setActiveStream] = useState<string>('all');
  const [targetGoalCode, setTargetGoalCode] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState('');
  const [showAllCourses, setShowAllCourses] = useState(false);

  useEffect(() => {
    let stream = streamParam;
    let targetCode = courseCodeParam;

    if (typeof window !== 'undefined') {
      if (!stream) {
        stream = localStorage.getItem('pathwise_ol_selected_stream') || '';
      }
      if (!targetCode && !isWhatIf) {
        targetCode = localStorage.getItem('pathwise_ol_selected_course_code') || '';
      }
    }

    if (stream) {
      setActiveStream(stream.toLowerCase().replace(' stream', ''));
    }
    setTargetGoalCode(targetCode);
  }, [streamParam, courseCodeParam, isWhatIf]);

  const targetCourse = useMemo(() => {
    if (!targetGoalCode || !courses.length) return null;
    return courses.find((c) => c.code === targetGoalCode) || null;
  }, [courses, targetGoalCode]);

  const filteredCourses = useMemo(() => {
    let result = courses;
    const q = searchQuery.trim().toLowerCase();

    if (activeStream !== 'all') {
      result = result.filter((c) => {
        const cStream = (c.streamName || '').toLowerCase();
        return cStream.includes(activeStream) || cStream.includes('other stream');
      });
    }

    if (q) {
      result = result.filter(
        (c) =>
          c.name.toLowerCase().includes(q) ||
          c.code.toLowerCase().includes(q) ||
          (c.degreeTitle && c.degreeTitle.toLowerCase().includes(q)) ||
          (c.streamName && c.streamName.toLowerCase().includes(q))
      );
    }

    // Sort to put target course first if found
    if (targetCourse) {
      result = [
        targetCourse,
        ...result.filter((c) => c.code !== targetCourse.code),
      ];
    }

    return result;
  }, [courses, activeStream, searchQuery, targetCourse]);

  // Top Most Relevant UGC Degrees
  const popularTitles = useMemo(
    () => [
      'Medicine',
      'Engineering',
      'Computer Science',
      'Software Engineering',
      'Management',
      'Law',
      'Architecture',
      'Dental Surgery',
      'Biological Science',
      'Agriculture',
      'Physical Science',
      'Quantity Surveying',
    ],
    []
  );

  // Most relevant courses shown by default (up to 12), expanded when searching or "Explore More Courses" is clicked
  const displayedCourses = useMemo(() => {
    if (searchQuery.trim()) return filteredCourses;
    if (showAllCourses) return filteredCourses;

    const popularMap = new Map<string, AcademicCourseDto>();

    // 1. Keep selected/target course visible if set
    if (targetCourse) {
      popularMap.set(targetCourse.code, targetCourse);
    }

    // 2. Add courses matching popular titles within the current filtered list
    popularTitles.forEach((title) => {
      const found = filteredCourses.find((c) => c.name.toLowerCase() === title.toLowerCase());
      if (found && !popularMap.has(found.code)) {
        popularMap.set(found.code, found);
      }
    });

    // 3. Fill up to 12 from filteredCourses if fewer popular titles match this stream
    if (popularMap.size < 12) {
      for (const c of filteredCourses) {
        if (!popularMap.has(c.code)) {
          popularMap.set(c.code, c);
        }
        if (popularMap.size >= 12) break;
      }
    }

    return Array.from(popularMap.values());
  }, [searchQuery, showAllCourses, filteredCourses, popularTitles, targetCourse]);

  // When clicking a course, save to localStorage and navigate directly to Universities sidebar option!
  const handleCourseClick = (course: AcademicCourseDto) => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('pathwise_ol_selected_course_code', course.code);
      localStorage.setItem('pathwise_ol_selected_course_name', course.name);
    }
    navigate(`/before-al/universities?courseCode=${course.code}`);
  };

  return (
    <AfterOlLayout
      title={t('afterOl.studyOptions.title', 'Courses & Degrees')}
      subtitle={t('afterOl.studyOptions.subtitle', 'Explore all university degree programmes and requirements under your chosen A/L stream.')}
    >
      <div className="space-y-6 font-sans">
        {/* Search Bar & Counter */}
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
          <div className="relative flex-1 max-w-xl">
            <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
              <Search className="w-5 h-5" />
            </div>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t('afterOl.studyOptions.searchPlaceholder', 'Search degrees or course codes (e.g. Medicine, Engineering, Computer Science)...')}
              className="w-full pl-11 pr-4 py-3 bg-white border border-slate-200/90 rounded-2xl text-[14px] text-slate-800 placeholder-slate-400 focus:outline-hidden focus:ring-2 focus:ring-[#0D645B]/20 focus:border-[#0D645B] shadow-2xs transition-all"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-xs text-slate-400 hover:text-slate-600 font-semibold cursor-pointer"
              >
                {t('afterOl.common.clear', 'Clear')}
              </button>
            )}
          </div>

          <div className="text-xs font-semibold text-slate-500">
            {t('courses.programmesFound', { count: filteredCourses.length, defaultValue: `${filteredCourses.length} Programmes Found` })}
          </div>
        </div>

        {/* Loading Spinner */}
        {loading ? (
          <div className="py-20 flex flex-col items-center justify-center gap-3">
            <div className="w-8 h-8 border-3 border-teal-600 border-t-transparent rounded-full animate-spin" />
            <span className="text-xs font-semibold text-slate-500">{t('afterOl.common.loadingDegrees', 'Loading university degrees...')}</span>
          </div>
        ) : (
          <>
            {/* Most Relevant Courses Grid (Top 12 by default) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-5">
              {displayedCourses.map((course) => {
                const isTarget = targetCourse?.code === course.code;

                return (
                  <div
                    key={course.code}
                    onClick={() => handleCourseClick(course)}
                    className={`flex items-center justify-between p-5 rounded-2xl border transition-all duration-150 cursor-pointer select-none shadow-2xs group ${
                      isTarget
                        ? 'border-[#0D645B] bg-[#E6F5F2] text-[#0D645B] shadow-xs ring-2 ring-[#0D645B]/20'
                        : 'bg-white border-slate-200/90 hover:border-[#B3E5DC] hover:bg-[#E6F5F2]/60 hover:text-[#0D645B] hover:shadow-xs text-[#1E293B]'
                    }`}
                  >
                    <span className="text-[15px] font-bold tracking-tight font-heading">
                      {getCourseTranslation(course.name, t)}
                    </span>
                    <ArrowRight className="w-4 h-4 opacity-0 group-hover:opacity-100 transition-opacity text-[#0D645B]" />
                  </div>
                );
              })}
            </div>

            {/* Explore More Courses / Show Fewer Button */}
            {!searchQuery.trim() && filteredCourses.length > 12 && (
              <div className="pt-2 flex justify-start">
                <button
                  type="button"
                  onClick={() => setShowAllCourses((prev) => !prev)}
                  className="inline-flex items-center gap-2 text-sm font-bold text-[#0D645B] hover:text-[#0A4E46] transition-colors cursor-pointer group hover:underline underline-offset-4"
                >
                  <span>
                    {showAllCourses
                      ? t('afterOl.studyOptions.showFewer', 'Show Fewer Courses')
                      : t('afterOl.studyOptions.exploreMore', { count: filteredCourses.length, defaultValue: `Explore More Courses (${filteredCourses.length} Available)` })}
                  </span>
                  {showAllCourses ? (
                    <ChevronUp className="w-4 h-4 group-hover:-translate-y-0.5 transition-transform" />
                  ) : (
                    <ChevronDown className="w-4 h-4 group-hover:translate-y-0.5 transition-transform" />
                  )}
                </button>
              </div>
            )}
          </>
        )}

        {/* If no match found */}
        {!loading && filteredCourses.length === 0 && (
          <div className="text-center py-12 bg-white rounded-3xl border border-slate-200/90 shadow-2xs">
            <p className="text-sm font-semibold text-slate-700 mb-1">
              {t('afterOl.studyOptions.noMatch', { query: searchQuery, defaultValue: `No courses matched "${searchQuery}"` })}
            </p>
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="mt-3 px-4 py-2 text-xs font-bold text-[#0D645B] bg-teal-50 rounded-xl hover:bg-teal-100 transition-colors cursor-pointer"
            >
              {t('afterOl.studyOptions.showAll', 'Show all courses')}
            </button>
          </div>
        )}
      </div>
    </AfterOlLayout>
  );
};
