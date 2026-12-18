'use client';

import React, { useState, useMemo, useEffect } from 'react';
import type { FC } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from '@/lib/routerCompat';
import { Search, ArrowRight, ChevronDown, ChevronUp } from 'lucide-react';
import { RooLoader } from '@/components/common/RooLoader';
import { AfterOlLayout } from '../AfterOlLayout';
import { getCourseTranslation } from '@/utils/translationHelpers';
import {
  AcademicCourseDto,
} from '@/services/afterOlApiService';
import { useAcademicCourses } from '@/hooks/queries/useAfterOlQueries';

export const CareerGoalSelectionPage: FC = () => {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const { data: coursesData, isPending } = useAcademicCourses();
  const courses = coursesData ?? [];
  const loading = isPending && !coursesData;

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedGoalId, setSelectedGoalId] = useState<string>(''); // No default selection
  const [showAllCareers, setShowAllCareers] = useState(false);

  // Top Commonly Chosen Careers from database (expanded to 18 to fill screen cleanly)
  const commonlyChosenCourses = useMemo(() => {
    if (!courses.length) return [];
    const popularTitles = [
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
      'Accountancy',
      'Accounting',
      'Business Information Systems',
      'Nursing',
      'Pharmacy',
      'Information Technology',
    ];

    const result: AcademicCourseDto[] = [];
    popularTitles.forEach((title) => {
      const found = courses.find((c) => c.name.toLowerCase() === title.toLowerCase());
      if (found && !result.some((r) => r.code === found.code)) {
        result.push(found);
      }
    });

    // Fill up to 18 if any were missing from database
    if (result.length < 18) {
      for (const c of courses) {
        if (!result.some((r) => r.code === c.code)) {
          result.push(c);
          if (result.length >= 18) break;
        }
      }
    }

    return result;
  }, [courses]);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('pathwise_ol_starting_point', 'goal');
    }
  }, []);

  const filteredGoals = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return courses;
    return courses.filter(
      (course) =>
        course.name.toLowerCase().includes(query) ||
        (course.degreeTitle && course.degreeTitle.toLowerCase().includes(query)) ||
        (course.streamName && course.streamName.toLowerCase().includes(query))
    );
  }, [courses, searchQuery]);

  // Display only top popular careers by default, expand to all when "Explore More" clicked or searching
  const displayedGoals = useMemo(() => {
    if (searchQuery.trim()) return filteredGoals;
    if (showAllCareers) return filteredGoals;

    const popularMap = new Map<string, AcademicCourseDto>();
    commonlyChosenCourses.forEach((c) => popularMap.set(c.code, c));

    // Keep selected career visible if chosen outside popular list
    if (selectedGoalId) {
      const selected = courses.find((c) => c.code === selectedGoalId);
      if (selected && !popularMap.has(selected.code)) {
        popularMap.set(selected.code, selected);
      }
    }

    if (popularMap.size === 0) {
      return filteredGoals.slice(0, 18);
    }
    return Array.from(popularMap.values());
  }, [searchQuery, showAllCareers, filteredGoals, commonlyChosenCourses, selectedGoalId, courses]);

  // When clicking a career, select it, save to localStorage, and navigate to Streams & Subjects!
  const handleSelectAndProceed = (code: string) => {
    setSelectedGoalId(code);
    if (typeof window !== 'undefined') {
      localStorage.setItem('pathwise_ol_starting_point', 'goal');
      localStorage.setItem('pathwise_ol_selected_course_code', code);
      const course = courses.find((c) => c.code === code);
      if (course) {
        localStorage.setItem('pathwise_ol_selected_course_name', course.name);
        if (course.streamName) {
          localStorage.setItem('pathwise_ol_selected_stream', course.streamName);
        }
      }
      localStorage.removeItem('pathwise_ol_selected_subjects');
    }
    navigate(`/before-al/streams-and-subjects?courseCode=${code}`);
  };

  return (
    <AfterOlLayout
      title={t('afterOl.goal.title', 'Career Goals')}
      subtitle={t('afterOl.goal.subtitle', 'Select your dream career goal to discover the required A/L stream and degree pathways.')}
    >
      <div className="pw-career space-y-5">
        <div className="pw-subject-search">
          <Search className="w-5 h-5 shrink-0" aria-hidden="true" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            aria-label={t('afterOl.goal.title', 'Career Goals')}
            placeholder={t('afterOl.goal.searchPlaceholder', 'Search career goals (e.g. Software Engineer, Doctor, Architect, Accountant)...')}
          />
          {searchQuery && (
            <button type="button" onClick={() => setSearchQuery('')} className="text-sm font-semibold hover:underline">
              {t('afterOl.common.clear', 'Clear')}
            </button>
          )}
        </div>

        {loading ? (
          <RooLoader label={t('afterOl.common.loadingCareers', 'Loading career goals from database...')} />
        ) : (
          <>
            <div className="pw-career-grid">
              {displayedGoals.map((course) => (
                <button
                  key={course.code}
                  type="button"
                  data-selected={selectedGoalId === course.code}
                  onClick={() => handleSelectAndProceed(course.code)}
                >
                  <span>{getCourseTranslation(course.name, t)}</span>
                  <ArrowRight size={18} aria-hidden="true" />
                </button>
              ))}
            </div>

            {/* Explore More Careers / Show Fewer Button - Left-aligned, no box */}
            {!searchQuery.trim() && courses.length > 18 && (
              <div className="pt-2 flex justify-start">
                <button
                  type="button"
                  aria-expanded={showAllCareers}
                  onClick={() => setShowAllCareers((prev) => !prev)}
                  className="inline-flex items-center gap-2 text-sm font-bold text-(--pine) hover:text-(--ink) transition-colors cursor-pointer group hover:underline underline-offset-4"
                >
                  <span>
                    {showAllCareers
                      ? t('afterOl.goal.showFewer', 'Show Fewer Careers')
                      : t('afterOl.goal.exploreMore', { count: courses.length, defaultValue: `Explore More Careers (${courses.length} Available)` })}
                  </span>
                  {showAllCareers ? (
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
        {!loading && filteredGoals.length === 0 && (
          <div className="text-center py-12 bg-[#fffbf0] rounded-2xl border border-slate-200/90 shadow-2xs">
            <p className="text-sm font-semibold text-slate-700 mb-1">
              {t('afterOl.goal.noMatch', { query: searchQuery, defaultValue: `No career goals matched "${searchQuery}"` })}
            </p>
            <p className="text-xs text-slate-500 mb-4">
              {t('afterOl.goal.noMatchHint', 'Try searching for a different keyword like "Medicine", "Engineering", or "Management".')}
            </p>
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="px-4 py-2 text-xs font-bold text-(--pine) bg-[#ffebac] rounded-xl hover:bg-(--gold) transition-colors cursor-pointer"
            >
              {t('afterOl.goal.showAll', 'Show all career goals')}
            </button>
          </div>
        )}
      </div>
    </AfterOlLayout>
  );
};
