'use client';
import { artsIssue, artsMatches, isArts } from '@/utils/arts';

import React, { useState, useMemo } from 'react';
import type { FC } from 'react';
import { useTranslation } from 'react-i18next';
import { useSearchParams, useNavigate } from '@/lib/routerCompat';
import {
  Search,
  ArrowRight,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { RooLoader } from '@/components/common/RooLoader';
import { AfterOlLayout } from '../AfterOlLayout';
import { getCourseTranslation } from '@/utils/translationHelpers';
import {
  AcademicCourseDto,
} from '@/services/afterOlApiService';
import { matchesCourseStream } from '@/utils/pathwayMatching';
import { useAcademicCourses } from '@/hooks/queries/useAfterOlQueries';

export const AlStudyOptionsPage: FC = () => {
  const { t } = useTranslation();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const subjectParam = searchParams.get('subjects') || '';
  const streamParam = searchParams.get('stream') || '';
  const courseCodeParam = searchParams.get('courseCode') || '';
  const isWhatIf = searchParams.get('explore') === '1';

  const { data: coursesData, isPending } = useAcademicCourses();
  const courses = coursesData ?? [];
  const loading = isPending && !coursesData;

  const stored = typeof window !== 'undefined' && !streamParam && !isWhatIf;
  const activeStream = streamParam || (stored && localStorage.getItem('pathwise_ol_selected_stream')) || 'all';
  const targetGoalCode = courseCodeParam || (stored && localStorage.getItem('pathwise_ol_selected_course_code')) || '';

  const [searchQuery, setSearchQuery] = useState('');
  const [showAllCourses, setShowAllCourses] = useState(false);

  const targetCourse = useMemo(() => {
    if (!targetGoalCode || !courses.length) return null;
    return courses.find((c) => c.code === targetGoalCode) || null;
  }, [courses, targetGoalCode]);

  const filteredCourses = useMemo(() => {
    let result = courses;
    const q = searchQuery.trim().toLowerCase();

    result = result.filter(course => matchesCourseStream(course, activeStream));

    if (isArts(activeStream) && subjectParam) {
      const chosen = subjectParam.replace('Electrical, Electronic and Information Technology', 'ElectricalTechnology')
        .split(',').map(x => x === 'ElectricalTechnology' ? 'Electrical, Electronic and Information Technology' : x);
      if (chosen.length !== 3 || artsIssue(chosen)) return [];
      result = result.filter(course => artsMatches(course.name, chosen));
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
    if (targetCourse && result.includes(targetCourse)) {
      result = [
        targetCourse,
        ...result.filter((c) => c.code !== targetCourse.code),
      ];
    }

    return result;
  }, [courses, activeStream, searchQuery, targetCourse, subjectParam]);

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
    if (targetCourse && filteredCourses.includes(targetCourse)) {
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
      <div className="pw-career space-y-5 pb-20">
        {/* Search Bar & Counter */}
        <div className="pw-subject-tools">
          <div className="pw-subject-search min-w-0">
            <Search size={20} aria-hidden="true" />
            <input
              aria-label={t('afterOl.studyOptions.title', 'Courses & Degrees')}
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t('afterOl.studyOptions.searchPlaceholder', 'Search degrees or course codes (e.g. Medicine, Engineering, Computer Science)...')}
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="text-sm font-semibold hover:underline"
              >
                {t('afterOl.common.clear', 'Clear')}
              </button>
            )}
          </div>

          <div role="status" className="text-sm font-semibold text-(--pine)">
            {t('courses.programmesFound', { count: filteredCourses.length, defaultValue: `${filteredCourses.length} Programmes Found` })}
          </div>
        </div>

        {loading ? (
          <RooLoader label={t('afterOl.common.loadingDegrees', 'Loading university degrees...')} />
        ) : (
          <>
            {/* Most Relevant Courses Grid (Top 12 by default) */}
            <div className="pw-career-grid">
              {displayedCourses.map((course) => (
                <button
                  key={course.code}
                  type="button"
                  data-selected={targetCourse?.code === course.code}
                  onClick={() => handleCourseClick(course)}
                >
                  <span>{getCourseTranslation(course.name, t)}</span>
                  <ArrowRight size={18} aria-hidden="true" />
                </button>
              ))}
            </div>

            {/* Explore More Courses / Show Fewer Button */}
            {!searchQuery.trim() && filteredCourses.length > 12 && (
              <div className="pt-2 flex justify-start">
                <button
                  type="button"
                  aria-expanded={showAllCourses}
                  onClick={() => setShowAllCourses((prev) => !prev)}
                  className="inline-flex items-center gap-2 text-sm font-bold text-(--pine) hover:text-(--ink) transition-colors cursor-pointer group hover:underline underline-offset-4"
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
          <div className="text-center py-12 bg-[#fffbf0] rounded-2xl border border-[#bdc9aa] shadow-2xs">
            <p className="text-sm font-semibold text-(--ink) mb-1">
              {t('afterOl.studyOptions.noMatch', { query: searchQuery, defaultValue: `No courses matched "${searchQuery}"` })}
            </p>
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="mt-3 px-4 py-2 text-xs font-bold text-(--pine) bg-[#ffebac] rounded-xl hover:bg-(--gold) transition-colors cursor-pointer"
            >
              {t('afterOl.studyOptions.showAll', 'Show all courses')}
            </button>
          </div>
        )}
      </div>
    </AfterOlLayout>
  );
};
