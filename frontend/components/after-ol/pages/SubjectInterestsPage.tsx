'use client';

import React, { useState, useMemo, useEffect } from 'react';
import type { FC } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from '@/lib/routerCompat';
import {
  Search,
  ArrowRight,
  RotateCcw,
} from 'lucide-react';
import { AfterOlLayout } from '../AfterOlLayout';
import { getStreamTranslation, getSubjectTranslation } from '@/utils/translationHelpers';
import {
  afterOlApiService,
  AcademicStreamDto,
  AcademicSubjectDto,
  AcademicCourseDto,
} from '@/services/afterOlApiService';
import {
  useAcademicStreams,
  useAcademicSubjects,
  useAcademicCourses,
} from '@/hooks/queries/useAfterOlQueries';

interface UnifiedSubject {
  name: string;
  category: string;
  associatedStreams: string[];
}

export const SubjectInterestsPage: FC = () => {
  const navigate = useNavigate();
  const { t } = useTranslation();

  const { data: streamsData, isPending: isStreamsPending } = useAcademicStreams();
  const { data: subjectsData, isPending: isSubPending } = useAcademicSubjects();
  const { data: coursesData, isPending: isCoursesPending } = useAcademicCourses();

  const streams = streamsData ?? [];
  const allSubjects = subjectsData ?? [];
  const courses = coursesData ?? [];

  const loading = (isStreamsPending && !streamsData) || (isSubPending && !subjectsData);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSubjectNames, setSelectedSubjectNames] = useState<string[]>([]);
  const [selectedStreamTarget, setSelectedStreamTarget] = useState<string>('');

  useEffect(() => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('pathwise_ol_starting_point', 'interests');
    }
  }, []);

  // Extract distinct subjects from stream table description + admin subjects
  const unifiedSubjects = useMemo<UnifiedSubject[]>(() => {
    if (!streams.length) return [];

    const map = new Map<string, UnifiedSubject>();

    // Parse from streams
    streams.forEach((st) => {
      const names = (st.description || '').split(',').map((n) => n.trim()).filter(Boolean);
      names.forEach((name) => {
        const existing = map.get(name.toLowerCase());
        if (existing) {
          if (!existing.associatedStreams.includes(st.name)) {
            existing.associatedStreams.push(st.name);
          }
        } else {
          map.set(name.toLowerCase(), {
            name,
            category: st.name.replace(' Stream', ''),
            associatedStreams: [st.name],
          });
        }
      });
    });

    // Also include from admin subjects (e.g. Arts basket)
    allSubjects.forEach((sub) => {
      const existing = map.get(sub.name.toLowerCase());
      if (existing) {
        if (!existing.associatedStreams.includes('Arts')) {
          existing.associatedStreams.push('Arts');
        }
      } else {
        map.set(sub.name.toLowerCase(), {
          name: sub.name,
          category: sub.basketCategory || 'Arts',
          associatedStreams: ['Arts'],
        });
      }
    });

    return Array.from(map.values());
  }, [streams, allSubjects]);

  // Top Most Popular Subjects (Sri Lankan A/L curriculum) - 24 Popular Subjects
  const commonlyChosenSubjects = useMemo(() => {
    if (!unifiedSubjects.length) return [];
    const popularNames = [
      'Biology',
      'Chemistry',
      'Physics',
      'Combined Mathematics',
      'Mathematics',
      'Information & Communication Technology (ICT)',
      'Accounting',
      'Business Studies',
      'Economics',
      'Agricultural Science',
      'Engineering Technology (ET)',
      'Science for Technology (SFT)',
      'BioSystems Technology (BST)',
      'Business Statistics',
      'Higher Mathematics',
      'Political Science',
      'Geography',
      'History',
      'English',
      'Logic & Scientific Method',
      'Communication and Media Studies',
      'Sinhala',
      'Tamil',
      'Art',
    ];

    const result: UnifiedSubject[] = [];
    popularNames.forEach((pName) => {
      const exact = unifiedSubjects.find(
        (s) => s.name.toLowerCase() === pName.toLowerCase()
      );
      const found =
        exact ||
        unifiedSubjects.find(
          (s) =>
            s.name.toLowerCase().includes(pName.toLowerCase()) ||
            pName.toLowerCase().includes(s.name.toLowerCase())
        );
      if (found && !result.some((r) => r.name.toLowerCase() === found.name.toLowerCase())) {
        result.push(found);
      }
    });

    // Fill remaining up to 24 from unifiedSubjects if any popular items weren't found
    if (result.length < 24) {
      for (const sub of unifiedSubjects) {
        if (!result.some((r) => r.name.toLowerCase() === sub.name.toLowerCase())) {
          result.push(sub);
          if (result.length >= 24) break;
        }
      }
    }

    return result;
  }, [unifiedSubjects]);

  const filteredSubjects = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return unifiedSubjects;
    return unifiedSubjects.filter(
      (item) =>
        item.name.toLowerCase().includes(query) ||
        item.category.toLowerCase().includes(query) ||
        item.associatedStreams.some((s) => s.toLowerCase().includes(query))
    );
  }, [unifiedSubjects, searchQuery]);

  // Display all subjects by default (commonly chosen prioritized first), no scroll or collapse
  const displayedSubjects = useMemo(() => {
    if (searchQuery.trim()) return filteredSubjects;

    const popularMap = new Map<string, UnifiedSubject>();
    commonlyChosenSubjects.forEach((s) => popularMap.set(s.name.toLowerCase(), s));

    // Keep all remaining subjects appended so everything is shown by default
    filteredSubjects.forEach((s) => {
      if (!popularMap.has(s.name.toLowerCase())) {
        popularMap.set(s.name.toLowerCase(), s);
      }
    });

    return Array.from(popularMap.values());
  }, [searchQuery, filteredSubjects, commonlyChosenSubjects]);

  // Handle subject toggle (allowing user to pick exactly up to 3)
  const handleToggle = (name: string) => {
    setSelectedSubjectNames((prev) => {
      if (prev.includes(name)) {
        return prev.filter((item) => item !== name);
      }
      if (prev.length >= 3) {
        return [...prev.slice(1), name];
      }
      return [...prev, name];
    });
  };

  // Determine which streams match the selected subjects
  const matchingStreams = useMemo(() => {
    if (selectedSubjectNames.length === 0 || !streams.length) return [];

    const streamScores = streams.map((st) => {
      const desc = (st.description || '').toLowerCase();
      let matches = 0;
      selectedSubjectNames.forEach((sel) => {
        if (desc.includes(sel.toLowerCase())) {
          matches++;
        }
      });
      return { stream: st, matches };
    });

    return streamScores
      .filter((s) => s.matches > 0)
      .sort((a, b) => b.matches - a.matches)
      .map((s) => s.stream);
  }, [selectedSubjectNames, streams]);

  // Set default target stream when matching streams change
  useEffect(() => {
    if (matchingStreams.length > 0) {
      setSelectedStreamTarget(matchingStreams[0].name);
    }
  }, [matchingStreams]);

  const activeStream = selectedStreamTarget || matchingStreams[0]?.name || 'Biological Science Stream';
  const topStream = matchingStreams[0];

  // Courses matching active recommended stream
  const streamCourses = useMemo(() => {
    if (!courses.length || !activeStream) return [];
    const streamBase = activeStream.replace(' Stream', '').toLowerCase().trim();
    return courses.filter((c) => {
      const cStream = (c.streamName || '').toLowerCase().trim();
      return (
        cStream === streamBase ||
        cStream.includes(streamBase) ||
        streamBase.includes(cStream)
      );
    });
  }, [courses, activeStream]);

  // Direct to Courses & Degrees page
  const handleExploreStream = (streamName: string, courseCode?: string) => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('pathwise_ol_starting_point', 'interests');
      localStorage.setItem('pathwise_ol_selected_stream', streamName);
      localStorage.setItem('pathwise_ol_selected_subjects', JSON.stringify(selectedSubjectNames));
      if (courseCode) {
        localStorage.setItem('pathwise_ol_selected_course_code', courseCode);
      }
    }
    const params = new URLSearchParams({
      stream: streamName,
      subjects: selectedSubjectNames.join(','),
    });
    if (courseCode) {
      params.set('courseCode', courseCode);
    }
    navigate(`/after-ol/study-options?${params.toString()}`);
  };

  const hasSelectedThree = selectedSubjectNames.length === 3;

  return (
    <AfterOlLayout
      title={t('afterOl.interests.title', 'Subject Interests')}
      subtitle={t('afterOl.interests.subtitle', 'Select up to 3 subjects you enjoy or want to study to see all matching A/L streams.')}
    >
      <div className="font-sans">
        <div className="flex flex-col lg:flex-row items-start gap-6 lg:gap-8">
          {/* LEFT SIDE: Subject Interests Grid */}
          <div className={`${hasSelectedThree ? 'w-full lg:w-[58%] xl:w-[60%] shrink-0' : 'flex-1 min-w-0 w-full'} space-y-4 transition-all duration-200`}>
            {/* Search Input Bar & Counter */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
              <div className="relative flex-1">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                  <Search className="w-4 h-4" />
                </div>
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={t('afterOl.interests.searchPlaceholder', 'Search subjects (e.g. Biology, Chemistry, Mathematics, ICT)...')}
                  className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200/90 rounded-2xl text-[13.5px] text-slate-800 placeholder-slate-400 focus:outline-hidden focus:ring-2 focus:ring-[#0D645B]/20 focus:border-[#0D645B] shadow-2xs transition-all"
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

              <div className="flex items-center gap-2 shrink-0">
                <span
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold ${
                    hasSelectedThree
                      ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                      : 'bg-slate-100 text-slate-700'
                  }`}
                >
                  {t('afterOl.interests.selectedCount', { count: selectedSubjectNames.length, defaultValue: `${selectedSubjectNames.length}/3 Subjects Selected` })}
                </span>
                {selectedSubjectNames.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setSelectedSubjectNames([])}
                    className="px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 text-xs font-semibold flex items-center gap-1 transition-colors cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>{t('afterOl.common.reset', 'Reset')}</span>
                  </button>
                )}
              </div>
            </div>

            {/* Loading Spinner */}
            {loading ? (
              <div className="py-20 flex flex-col items-center justify-center gap-3">
                <div className="w-8 h-8 border-3 border-teal-600 border-t-transparent rounded-full animate-spin" />
                <span className="text-xs font-semibold text-slate-500">{t('afterOl.common.loadingSubjects', 'Loading subjects...')}</span>
              </div>
            ) : (
              /* Subject Grid - Card size identical to Career Goal cards */
              <div className={`grid ${hasSelectedThree ? 'grid-cols-1 sm:grid-cols-2 gap-4 md:gap-5' : 'grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 md:gap-5'}`}>
                {displayedSubjects.map((subject) => {
                  const isSelected = selectedSubjectNames.includes(subject.name);

                  return (
                    <div
                      key={subject.name}
                      onClick={() => handleToggle(subject.name)}
                      className={`flex items-center justify-between p-4.5 md:py-5 md:px-6 rounded-2xl border transition-all duration-150 cursor-pointer select-none shadow-2xs group min-h-[70px] md:min-h-[76px] ${
                        isSelected
                          ? 'bg-[#E6F5F2] border-[#0D645B] text-[#0D645B] shadow-xs ring-2 ring-[#0D645B]/20 font-bold'
                          : 'bg-white border-slate-200/90 hover:border-[#B3E5DC] hover:bg-[#E6F5F2]/60 hover:text-[#0D645B] hover:shadow-xs text-[#1E293B]'
                      }`}
                    >
                      <span className="text-[15.5px] font-bold tracking-tight font-heading">
                        {getSubjectTranslation(subject.name, t)}
                      </span>
                      <ArrowRight
                        className={`w-4 h-4 transition-transform shrink-0 ${
                          isSelected
                            ? 'text-[#0D645B] translate-x-0.5 opacity-100'
                            : 'opacity-0 group-hover:opacity-100 text-[#0D645B]'
                        }`}
                      />
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* RIGHT SIDE: Matching Streams List (Card size identical to Career Goal cards) */}
          {hasSelectedThree && matchingStreams.length > 0 && (
            <div className="w-full lg:w-[42%] xl:w-[40%] lg:max-w-[460px] shrink-0 space-y-4 animate-in fade-in zoom-in-95 duration-150">
              <div className="flex items-center justify-between px-1">
                <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                  {t('afterOl.interests.matchingStreams', { count: matchingStreams.length, defaultValue: `Matching A/L Streams (${matchingStreams.length})` })}
                </span>
                <span className="text-xs font-semibold text-teal-800 bg-teal-50 px-2.5 py-1 rounded-lg border border-teal-200/70">
                  {t('afterOl.interests.matchesSelected', 'Matches your selected subjects')}
                </span>
              </div>

              {/* Streams stacked one below the other with identical career card dimensions */}
              <div className="flex flex-col gap-4 md:gap-5">
                {matchingStreams.map((st, idx) => {
                  const isTop = idx === 0;
                  const isSelected = activeStream.toLowerCase() === st.name.toLowerCase();

                  return (
                    <div
                      key={st.id || st.code || st.name}
                      onClick={() => setSelectedStreamTarget(st.name)}
                      className={`flex items-center justify-between p-4.5 md:py-5 md:px-6 rounded-2xl border transition-all duration-150 cursor-pointer select-none shadow-2xs group min-h-[70px] md:min-h-[76px] ${
                        isSelected
                          ? 'bg-[#E6F5F2] border-[#0D645B] text-[#0D645B] shadow-xs ring-2 ring-[#0D645B]/20 font-bold'
                          : 'bg-white border-slate-200/90 hover:border-[#B3E5DC] hover:bg-[#E6F5F2]/60 hover:text-[#0D645B] hover:shadow-xs text-[#1E293B]'
                      }`}
                    >
                      <div className="flex flex-col justify-center">
                        {isTop && (
                          <div className="flex items-center gap-2 mb-1">
                            <span className="px-2 py-0.5 rounded-full text-white font-mono text-[9.5px] font-bold bg-[#0D645B]">
                              {t('afterOl.interests.topRecommendedBadge', 'TOP RECOMMENDED STREAM')}
                            </span>
                          </div>
                        )}
                        <span className="text-[15.5px] font-bold tracking-tight font-heading">
                          {getStreamTranslation(st.name, t)}
                        </span>
                      </div>

                      <ArrowRight
                        className={`w-4 h-4 shrink-0 transition-transform ${
                          isSelected
                            ? 'text-[#0D645B] translate-x-0.5 opacity-100'
                            : 'opacity-0 group-hover:opacity-100 text-[#0D645B]'
                        }`}
                      />
                    </div>
                  );
                })}
              </div>

              {/* One button at bottom */}
              <div className="pt-1">
                <button
                  type="button"
                  onClick={() => handleExploreStream(activeStream)}
                  className="w-full sm:w-auto px-6 py-3.5 rounded-xl bg-[#0D645B] hover:bg-[#094741] text-white text-[13.5px] font-extrabold shadow-xs hover:shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  <span>{t('afterOl.common.viewCourses', 'View Courses')}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>

              {/* Admission Info Banner */}
              <div className="p-3.5 rounded-2xl bg-teal-50/70 border border-teal-100/80 text-xs text-teal-900 leading-relaxed font-medium">
                {t('afterOl.interests.admissionInfo', 'Direct university admission across state universities based on national G.C.E. A/L Z-score cutoffs and UGC intake regulations.')}
              </div>
            </div>
          )}
        </div>
      </div>
    </AfterOlLayout>
  );
};
