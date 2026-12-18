'use client';

import React, { useState, useMemo, useEffect } from 'react';
import type { FC } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from '@/lib/routerCompat';
import {
  Search, Check, Plus, X,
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
        getSubjectTranslation(item.name, t).toLowerCase().includes(query) ||
        item.category.toLowerCase().includes(query) ||
        item.associatedStreams.some((s) => s.toLowerCase().includes(query))
    );
  }, [unifiedSubjects, searchQuery, t]);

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
    navigate(`/before-al/course?${params.toString()}`);
  };

  const showMatches = selectedSubjectNames.length === 3 && matchingStreams.length > 0;
  const searchLabel = t('afterOl.interests.searchLabel', 'Search subjects');

  return (
    <AfterOlLayout
      title={t('afterOl.interests.title', 'Subject Interests')}
      subtitle={t('afterOl.interests.subtitle', 'Select up to 3 subjects you enjoy or want to study to see all matching A/L streams.')}
    >
      <div className="pw-interests font-sans">
        <div className="pw-subject-tools">
          <div className="pw-subject-search">
            <Search size={19} aria-hidden="true" />
            <input
              type="text"
              aria-label={searchLabel}
              value={searchQuery}
              onChange={event => setSearchQuery(event.target.value)}
              placeholder={searchLabel}
            />
            {searchQuery && (
              <button type="button" onClick={() => setSearchQuery('')} aria-label={t('afterOl.common.clear', 'Clear')}>
                <X size={18} aria-hidden="true" />
              </button>
            )}
          </div>
          <span className="pw-subject-count" role="status">
            {t('afterOl.interests.selectedCount', { count: selectedSubjectNames.length, defaultValue: `${selectedSubjectNames.length}/3 Subjects Selected` })}
          </span>
          <button type="button" className="pw-subject-reset" disabled={!selectedSubjectNames.length}
            onClick={() => setSelectedSubjectNames([])}>
            <RotateCcw size={16} aria-hidden="true" />
            {t('afterOl.common.reset', 'Reset')}
          </button>
        </div>
        {selectedSubjectNames.length > 0 && (
          <div className="pw-picked">
            {selectedSubjectNames.map(name => (
              <button type="button" key={name} onClick={() => handleToggle(name)}
                aria-label={t('afterOl.common.clear', 'Clear') + ' ' + getSubjectTranslation(name, t)}>
                {getSubjectTranslation(name, t)} <X size={15} aria-hidden="true" />
              </button>
            ))}
          </div>
        )}
        <div className="pw-interest-layout">
          {loading ? (
            <p role="status" className="py-10 text-center">{t('afterOl.common.loadingSubjects', 'Loading subjects...')}</p>
          ) : (
            <div className="pw-subject-grid">
              {!displayedSubjects.length && searchQuery.trim() && (
                <p role="status">{t('afterOl.interests.noSubjectsFound', 'No matching subjects.')}</p>
              )}
              {displayedSubjects.map(({ name }) => {
                const selected = selectedSubjectNames.includes(name);
                return (
                  <button key={name} type="button" aria-pressed={selected} onClick={() => handleToggle(name)}>
                    <span className="pw-subject-mark" aria-hidden="true">
                      {selected ? <Check size={16} strokeWidth={3} /> : <Plus size={15} />}
                    </span>
                    <span>{getSubjectTranslation(name, t)}</span>
                  </button>
                );
              })}
            </div>
          )}
          {showMatches && (
            <aside className="pw-stream-matches">
              <h2>{t('afterOl.interests.matchingStreams', { count: matchingStreams.length, defaultValue: `Matching A/L Streams (${matchingStreams.length})` })}</h2>
              <p>{t('afterOl.interests.matchesSelected', 'Matches your selected subjects')}</p>
              {matchingStreams.map((stream, index) => (
                <button type="button" key={stream.id || stream.code || stream.name}
                  aria-pressed={activeStream.toLowerCase() === stream.name.toLowerCase()}
                  onClick={() => setSelectedStreamTarget(stream.name)}>
                  {index === 0 && <small>{t('afterOl.interests.topRecommendedBadge', 'TOP RECOMMENDED STREAM')}</small>}
                  {getStreamTranslation(stream.name, t)}
                </button>
              ))}
              <button type="button" className="pw-view-courses" onClick={() => handleExploreStream(activeStream)}>
                {t('afterOl.common.viewCourses', 'View Courses')} <ArrowRight size={18} aria-hidden="true" />
              </button>
              <p>{t('afterOl.interests.admissionInfo', 'Direct university admission across state universities based on national G.C.E. A/L Z-score cutoffs and UGC intake regulations.')}</p>
            </aside>
          )}
        </div>
      </div>
    </AfterOlLayout>
  );
};
