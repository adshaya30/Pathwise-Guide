'use client';

import { useState, useEffect, useMemo, useRef, type FC } from 'react';
import { useNavigate } from '@/lib/routerCompat';
import { Search, Filter, BookOpen, Building2, TrendingUp, ArrowRight, MapPin, Loader2, CheckCircle2 } from 'lucide-react';
import { AfterAlLayout } from '@/components/after-al/AfterAlLayout';
import { Skeleton, TableSkeleton } from '@/components/common/skeleton';
import { useCutoffFilters, useStudentCutoffMarks } from '@/hooks/queries/useAfterAlQueries';
import { useStudentEligibility } from '@/hooks/useStudentEligibility';
import { InputField } from '@/components/InputField';
import { SelectField } from '@/components/SelectField';
import { Pagination } from '@/components/Pagination';
import { formatUniversityName, formatDegreeName } from '@/constants/universities';

const ITEMS_PER_PAGE = 10;

export const ZScoreInfoPage: FC = () => {
  const { result: userResult, courses: userCourses, hasResult, isLoading: profileLoading } = useStudentEligibility();
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearchQuery, setDebouncedSearchQuery] = useState('');
  const [selectedYear, setSelectedYear] = useState<string>('All');
  const [currentPage, setCurrentPage] = useState<number>(1);
  const searchTimeoutRef = useRef<number | null>(null);

  const { data: filtersRes } = useCutoffFilters();
  const availableYears = useMemo(() => {
    if (filtersRes?.academicYears && filtersRes.academicYears.length > 0) {
      return filtersRes.academicYears.filter((y) => y && !y.includes('---') && !y.startsWith(':'));
    }
    return ['2026/27', '2025/26', '2024/25', '2023/24'];
  }, [filtersRes]);

  const {
    data: cutoffsData,
    isPending: isCutoffsPending,
    isFetching: isCutoffsFetching,
  } = useStudentCutoffMarks(
    userResult?.district
      ? {
          academicYear: selectedYear !== 'All' ? selectedYear : undefined,
          district: userResult.district,
          search: debouncedSearchQuery.trim() || undefined,
        }
      : undefined,
    Boolean(hasResult && userResult?.district)
  );

  const cutoffs = cutoffsData ?? [];
  const isInitialLoading = hasResult && Boolean(userResult?.district) && isCutoffsPending && !cutoffsData;
  const hasLoadedCutoffs = Boolean(cutoffsData);
  const isRefreshing = isCutoffsFetching && !isInitialLoading;

  useEffect(() => {
    return () => {
      if (searchTimeoutRef.current !== null) {
        window.clearTimeout(searchTimeoutRef.current);
      }
    };
  }, []);

  const handleSearchChange = (value: string) => {
    setSearchQuery(value);
    if (searchTimeoutRef.current !== null) {
      window.clearTimeout(searchTimeoutRef.current);
    }
    searchTimeoutRef.current = window.setTimeout(() => {
      setDebouncedSearchQuery(value);
      setCurrentPage(1);
      searchTimeoutRef.current = null;
    }, 350);
  };

  // Normalize a string for fuzzy course/degree/uni name matching
  const normalize = (s?: string | null): string => (s || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  const normalizedSearchQuery = debouncedSearchQuery.trim().toLowerCase();

  // Keep only rows that belong to the student's result: same district + one of their matched courses
  const filteredCutoffs = useMemo(() => {
    return (
      cutoffs
        .filter((item) => {
          // Filter out corrupted / OCR separator rows
          if (!item.degree || item.degree.includes('---') || item.degree.startsWith(':') || item.degree.length < 2) {
            return false;
          }
          if (item.university && (item.university.includes('---') || item.university.startsWith(':'))) {
            return false;
          }
          if (item.district && (item.district.includes('---') || item.district.startsWith(':'))) {
            return false;
          }

          // Filter out non-Z-Score values (e.g. intake seat quotas like 5, 8, 10 from Table 2/3)
          if (item.zScore !== null && item.zScore !== undefined) {
            const zNum = Number(item.zScore);
            if (zNum > 3.0 || zNum < -1.0) {
              return false;
            }
          }

          // Only the student's own district (matches the fetched district filter)
          if (userResult?.district && item.district && normalize(item.district) !== normalize(userResult.district)) {
            return false;
          }

          // Only courses/university that relate to the student's evaluated results
          const degree = normalize(item.degree);
          const uni = normalize(item.university);
          const matchesUserCourse =
            userCourses.length === 0 ||
            userCourses.some((c) => {
              const cName = normalize(c.courseName);
              const cUni = normalize(c.university);
              return (
                (degree.length > 0 && (degree.includes(cName) || cName.includes(degree))) &&
                (uni.length > 0 && (uni.includes(cUni) || cUni.includes(uni)))
              );
            });
          if (!matchesUserCourse) {
            return false;
          }

          // Search Match
          const matchesSearch =
            !normalizedSearchQuery ||
            (item.degree && item.degree.toLowerCase().includes(normalizedSearchQuery)) ||
            (item.university && item.university.toLowerCase().includes(normalizedSearchQuery));

          // Year Match
          const matchesYear = selectedYear === 'All' || item.academicYear === selectedYear;

          return matchesSearch && matchesYear;
        })
        .sort((a, b) => {
          const aVal = a.zScore !== null && a.zScore !== undefined ? Number(a.zScore) : -Infinity;
          const bVal = b.zScore !== null && b.zScore !== undefined ? Number(b.zScore) : -Infinity;
          return bVal - aVal;
        })
    );
  }, [cutoffs, userResult, userCourses, normalizedSearchQuery, selectedYear]);

  const totalPages = Math.ceil(filteredCutoffs.length / ITEMS_PER_PAGE) || 1;

  // Sliced data for pagination
  const paginatedCutoffs = useMemo(() => {
    const start = (currentPage - 1) * ITEMS_PER_PAGE;
    return filteredCutoffs.slice(start, start + ITEMS_PER_PAGE);
  }, [filteredCutoffs, currentPage]);

  const yearOptions = [
    { label: 'All Years', value: 'All' },
    ...(availableYears.length > 0
      ? availableYears.map((y) => ({ label: y, value: y }))
      : [
          { label: '2025/26', value: '2025/26' },
          { label: '2024/25', value: '2024/25' },
        ]),
  ];

  const busy = profileLoading || (hasResult && (isInitialLoading || !hasLoadedCutoffs));

  return (
    <AfterAlLayout
      title="Z-Score Info"
      subtitle="Published UGC cutoff Z-scores by degree, university, and academic year."
    >
      <div className="space-y-6">
        {busy ? (
          <div role="status" aria-busy="true" aria-label="Loading Z-Score cutoffs" className="space-y-6">
            <div className="bg-white p-4 md:p-5 rounded-2xl border border-slate-200/90 shadow-2xs flex flex-wrap items-center justify-between gap-3 animate-pulse">
              <div className="flex flex-wrap items-center gap-3 flex-1 min-w-[280px]">
                <Skeleton className="h-10 flex-1 min-w-[220px] rounded-xl" />
                <Skeleton className="h-10 min-w-[160px] rounded-xl" />
              </div>
              <Skeleton className="h-8 w-36 rounded-xl" />
            </div>
            <TableSkeleton
              columns={5}
              rows={8}
              headerTitles={['Degree Programme', 'University', 'District', 'Minimum Z-Score']}
              columnWidths={['w-64', 'w-56', 'w-28', 'w-24']}
            />
          </div>
        ) : !hasResult ? (
          <div className="bg-white rounded-3xl border border-slate-200/80 shadow-2xs p-10 md:p-14 text-center space-y-4">
            <div className="w-16 h-16 rounded-2xl flex items-center justify-center mx-auto shadow-md shadow-[#1b497d]/20">
              <img src="/images/after-al-logo.png" alt="PathWise Logo" className="w-16 h-16 rounded-2xl object-cover" />
            </div>
            <div className="max-w-md mx-auto">
              <h2 className="text-xl font-bold text-slate-900 font-heading">
                Enter Your A/L Results to View Z-Score Info
              </h2>
              <p className="text-sm text-slate-500 mt-2 leading-relaxed">
                Please enter your A/L stream, district, and Z-Score in the{' '}
                <strong className="text-slate-700">My A/L Results</strong> page. We'll then show only the
                published cutoff Z-scores for the courses and universities matching your results.
              </p>
            </div>
            <div className="pt-2">
              <button
                type="button"
                onClick={() => navigate('/after-al/results')}
                className="inline-flex items-center gap-2 px-6 py-3 bg-[#1b497d] hover:bg-[#153860] text-white rounded-2xl text-sm font-bold shadow-md shadow-[#1b497d]/20 transition-all cursor-pointer"
              >
                <span>Go to My A/L Results</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        ) : (
          <>
            {/* Filter Controls Bar */}
            <div className="bg-white p-4 md:p-5 rounded-2xl border border-slate-200/90 shadow-2xs flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-3 flex-1 min-w-[280px]">
                {/* Search Input using InputField Component */}
                <div className="flex-1 min-w-[220px]">
                  <InputField
                    icon={<Search className="w-4 h-4 text-slate-400" />}
                    value={searchQuery}
                    onChange={(e) => handleSearchChange(e.target.value)}
                    placeholder="Search degree or university..."
                    className="bg-slate-50 border-slate-200 py-2.5 text-sm rounded-xl focus:ring-2 focus:ring-[#1b497d]/20 focus:border-[#1b497d]"
                  />
                </div>

                {/* Academic Year Filter with Label */}
                <div className="flex items-center gap-2 min-w-[160px]">
                  <span className="text-xs font-bold text-slate-500 whitespace-nowrap uppercase tracking-wider">Year:</span>
                  <div className="flex-1">
                    <SelectField
                      value={selectedYear}
                      onChange={(e) => {
                        setSelectedYear(e.target.value);
                        setCurrentPage(1);
                      }}
                      options={yearOptions}
                      className="bg-slate-50 border-slate-200 py-2.5 text-sm rounded-xl"
                    />
                  </div>
                </div>
              </div>

              <div className="text-xs font-bold text-slate-500 flex items-center gap-1.5 px-3 py-1.5 bg-slate-50 rounded-xl border border-slate-200/70">
                <Filter className="w-3.5 h-3.5 text-slate-400" />
                {isRefreshing && <Loader2 className="w-3.5 h-3.5 text-[#1b497d] animate-spin" />}
                <span>Showing <span className="text-[#1b497d] font-extrabold">{filteredCutoffs.length}</span> records</span>
              </div>
            </div>

            {/* Z-Score Data Table */}
            <div className="bg-white rounded-3xl border border-slate-200/90 shadow-2xs overflow-hidden">
              {filteredCutoffs.length === 0 ? (
                <div className="py-16 text-center px-4">
                  <div className="w-12 h-12 rounded-2xl bg-[#1b497d]/10 text-[#1b497d] flex items-center justify-center mx-auto mb-3">
                    <TrendingUp className="w-6 h-6" />
                  </div>
                  <h3 className="text-base font-bold text-slate-800">No Matching Z-Score Records</h3>
                  <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
                    No published cutoff Z-scores found for the courses matching your results in your district.
                    Try selecting "All Years" or widening your search.
                  </p>
                </div>
              ) : (
                <>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse table-auto min-w-[560px]">
                      <thead>
                        <tr className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                          <th className="py-3.5 px-6 w-[38%]">Degree</th>
                          <th className="py-3.5 px-6 w-[36%]">University</th>
                          <th className="py-3.5 px-6 w-[13%] whitespace-nowrap">District</th>
                          <th className="py-3.5 px-6 w-[13%] text-right whitespace-nowrap">Cutoff Z-Score</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-sm">
                        {paginatedCutoffs.map((row, idx) => {
                          const zVal = row.zScore !== null && row.zScore !== undefined ? Number(row.zScore) : null;
                          const fullUniName = formatUniversityName(row.university, row.degree);
                          const cleanDegree = formatDegreeName(row.degree);

                          return (
                            <tr
                              key={row.id || `${row.academicYear}-${row.degree}-${row.university}-${idx}`}
                              className="hover:bg-slate-50/60 transition-colors"
                            >
                              {/* Degree */}
                              <td className="py-4 px-6 font-semibold text-slate-900">
                                <div className="flex items-center gap-2">
                                  <BookOpen className="w-4 h-4 text-[#1b497d] flex-shrink-0 hidden sm:block" />
                                  <span>{cleanDegree}</span>
                                </div>
                              </td>

                              {/* University */}
                              <td className="py-4 px-6 text-slate-700 font-medium">
                                <div className="flex items-center gap-1.5">
                                  <Building2 className="w-3.5 h-3.5 text-slate-400 flex-shrink-0 hidden sm:block" />
                                  <span>{fullUniName}</span>
                                </div>
                              </td>

                              {/* District */}
                              <td className="py-4 px-6 text-slate-600 text-xs font-medium whitespace-nowrap">
                                <div className="flex items-center gap-1.5">
                                  <MapPin className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                                  <span>{row.district || userResult?.district || 'General'}</span>
                                </div>
                              </td>

                              {/* Cutoff Z-Score */}
                              <td className="py-4 px-6 text-right font-bold text-[#1b497d] font-mono text-base whitespace-nowrap">
                                {zVal !== null ? zVal.toFixed(4) : (
                                  row.status?.toUpperCase().includes('NVQ') ? (
                                    <span className="inline-block px-2 py-0.5 rounded text-xs font-bold bg-purple-100 text-purple-800 border border-purple-200">
                                      {row.status}
                                    </span>
                                  ) : (
                                    row.status || 'NQC'
                                  )
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>

                  {/* Reusable Pagination */}
                  <Pagination
                    currentPage={currentPage}
                    totalPages={totalPages}
                    totalItems={filteredCutoffs.length}
                    itemsPerPage={ITEMS_PER_PAGE}
                    onPageChange={setCurrentPage}
                  />
                </>
              )}
            </div>
          </>
        )}
      </div>
    </AfterAlLayout>
  );
};
