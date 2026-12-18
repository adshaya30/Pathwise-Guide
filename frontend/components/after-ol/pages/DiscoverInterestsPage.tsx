'use client';

import React, { useState, useMemo, useEffect } from 'react';
import type { FC } from 'react';
import { useNavigate } from '@/lib/routerCompat';
import {
  Compass,
  ArrowRight,
  BookOpen,
  GraduationCap,
  Sparkles,
  Layers,
  Users,
  Clock,
  Search,
} from 'lucide-react';
import { AfterOlLayout } from '../AfterOlLayout';
import {
  afterOlApiService,
  AcademicStreamDto,
  AcademicCourseDto,
  AcademicUniCodeDto,
  AcademicOlRequirementDto,
} from '@/services/afterOlApiService';
import { useAllAfterOlPathwayData } from '@/hooks/queries/useAfterOlQueries';
import { CourseHandbookModal } from '../CourseHandbookModal';

export const DiscoverInterestsPage: FC = () => {
  const navigate = useNavigate();

  const { data: pathwayData, isPending } = useAllAfterOlPathwayData();
  const streams = pathwayData?.streams ?? [];
  const courses = pathwayData?.courses ?? [];
  const uniCodes = pathwayData?.uniCodes ?? [];
  const olRequirements = pathwayData?.olRequirements ?? [];
  const loading = isPending && !pathwayData;

  const [searchQuery, setSearchQuery] = useState('');
  const [modalCourse, setModalCourse] = useState<AcademicCourseDto | null>(null);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('pathwise_ol_starting_point', 'discover');
    }
  }, []);

  const filteredStreams = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return streams;
    return streams.filter(
      (st) =>
        st.name.toLowerCase().includes(q) ||
        st.code.toLowerCase().includes(q) ||
        (st.description && st.description.toLowerCase().includes(q))
    );
  }, [streams, searchQuery]);

  const handleSelectStream = (streamName: string) => {
    navigate(`/before-al/streams-and-subjects?stream=${encodeURIComponent(streamName)}`);
  };

  const activeOlRequirement = useMemo(() => {
    if (!modalCourse) return null;
    return (
      olRequirements.find(
        (ol) =>
          ol.courseOfStudy?.toLowerCase() === modalCourse.name?.toLowerCase() ||
          (ol.uniCodes && ol.uniCodes.includes(modalCourse.code))
      ) || null
    );
  }, [modalCourse, olRequirements]);

  return (
    <AfterOlLayout
      title="Discover All A/L Streams"
      subtitle="Not sure what to become yet? Browse all official A/L streams, their approved subjects, and the wide array of university degree programmes they unlock."
    >
      <div className="space-y-6 font-sans">
        {/* Search Input Bar */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
          <div className="relative flex-1 max-w-xl">
            <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
              <Search className="w-5 h-5" />
            </div>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search streams or subjects (e.g. Science, Maths, Commerce, Technology)..."
              className="w-full pl-11 pr-4 py-3 bg-white border border-slate-200/90 rounded-2xl text-[14px] text-slate-800 placeholder-slate-400 focus:outline-hidden focus:ring-2 focus:ring-[#0D645B]/20 focus:border-[#0D645B] shadow-2xs transition-all"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-xs text-slate-400 hover:text-slate-600 font-semibold cursor-pointer"
              >
                Clear
              </button>
            )}
          </div>

          <div className="text-xs font-semibold text-slate-500">
            {filteredStreams.length} Official A/L Streams
          </div>
        </div>

        {/* Loading Spinner */}
        {loading ? (
          <div className="py-20 flex flex-col items-center justify-center gap-3">
            <div className="w-8 h-8 border-3 border-teal-600 border-t-transparent rounded-full animate-spin" />
            <span className="text-xs font-semibold text-slate-500">Loading official streams...</span>
          </div>
        ) : (
          /* Streams Grid */
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {filteredStreams.map((st) => {
              const streamSubjects = (st.description || '')
                .split(',')
                .map((s) => s.trim())
                .filter(Boolean);

              // Find courses belonging to this stream
              const streamKeyword = st.name.toLowerCase().replace(' stream', '');
              const streamCourses = courses.filter((c) =>
                c.streamName?.toLowerCase().includes(streamKeyword)
              );

              return (
                <div
                  key={st.id || st.code}
                  className="bg-white border border-slate-200/90 rounded-3xl p-6 shadow-2xs hover:shadow-md transition-all flex flex-col justify-between"
                >
                  <div className="space-y-4">
                    {/* Top Stream Badges */}
                    <div className="flex items-center justify-between gap-2">
                      <span className="px-2.5 py-0.5 rounded-full bg-teal-50 text-teal-800 border border-teal-200/70 font-mono text-[11px] font-bold">
                        {st.code}
                      </span>
                      <span className="text-xs font-bold text-slate-600 flex items-center gap-1">
                        <GraduationCap className="w-3.5 h-3.5 text-[#0D645B]" />
                        {streamCourses.length} Degree Programmes
                      </span>
                    </div>

                    {/* Stream Name */}
                    <h3 className="text-xl font-extrabold text-slate-900 font-heading">
                      {st.name}
                    </h3>

                    {/* Approved Subjects */}
                    <div>
                      <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-2">
                        Approved Stream Subjects:
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {streamSubjects.map((sub) => (
                          <span
                            key={sub}
                            className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 text-xs font-medium"
                          >
                            {sub}
                          </span>
                        ))}
                      </div>
                    </div>

                    {/* Sample Key Degree Programs */}
                    {streamCourses.length > 0 && (
                      <div className="pt-2 border-t border-slate-100">
                        <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                          Sample Degree Programmes:
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {streamCourses.slice(0, 4).map((c) => (
                            <button
                              key={c.code}
                              type="button"
                              onClick={() => setModalCourse(c)}
                              className="text-xs font-semibold text-teal-800 hover:text-teal-950 hover:underline flex items-center gap-1 cursor-pointer"
                            >
                              <span>{c.name}</span>
                              <span className="text-[10px] text-slate-400">({c.code})</span>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Card Bottom CTA */}
                  <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-end">
                    <button
                      type="button"
                      onClick={() => handleSelectStream(st.name)}
                      className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-[#0D645B] hover:bg-[#094741] text-white text-xs font-bold shadow-2xs hover:shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <span>Explore {st.name}</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* UGC Handbook Format Course Details Modal */}
      <CourseHandbookModal
        isOpen={!!modalCourse}
        onClose={() => setModalCourse(null)}
        course={modalCourse}
        uniCodes={uniCodes}
        olRequirement={activeOlRequirement}
      />
    </AfterOlLayout>
  );
};
