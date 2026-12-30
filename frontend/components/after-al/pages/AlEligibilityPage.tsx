'use client';

import Image from 'next/image';
import { useMemo, useState, type FC, type ReactNode } from 'react';
import { useNavigate } from '@/lib/routerCompat';
import { getCourseTranslation, getUniversityTranslation } from '@/utils/translationHelpers';
import { useTranslation } from 'react-i18next';
import { BookOpen, ArrowRight, Search, X, Sparkles } from 'lucide-react';
import { AfterAlLayout } from '@/components/after-al/AfterAlLayout';
import { CardSkeleton, Skeleton } from '@/components/common/skeleton';
import { handbookPage } from '@/utils/handbook';
import { EligibilityBadge, type EligibilityStatus } from '@/components/common/EligibilityBadge';
import { SavedCourseButton } from '@/components/common/SavedCourseButton';
import { Pagination } from '@/components/Pagination';
import { useStudentEligibility } from '@/hooks/useStudentEligibility';
import { formatCutoff, compareCutoffDescending, formatZScoreDiff, type EvaluatedCourse } from '@/utils/eligibilityUtils';

const ITEMS_PER_PAGE = 10;

type FilterType = 'All' | 'Eligible' | 'Needs review' | 'Not eligible';

// Known common abbreviations / aliases for Sri Lankan state universities & courses
const ALIAS_MAP: Record<string, string[]> = {
  uoc: ['colombo', 'university of colombo'],
  uop: ['peradeniya', 'university of peradeniya'],
  pera: ['peradeniya', 'university of peradeniya'],
  uom: ['moratuwa', 'university of moratuwa'],
  mora: ['moratuwa', 'university of moratuwa'],
  sjp: ['sri jayewardenepura', 'jayewardenepura', 'usjp'],
  jpura: ['sri jayewardenepura', 'jayewardenepura'],
  kln: ['kelaniya', 'university of kelaniya'],
  ruh: ['ruhuna', 'university of ruhuna'],
  jfn: ['jaffna', 'university of jaffna'],
  est: ['eastern', 'eastern university'],
  seu: ['south eastern', 'south eastern university'],
  rjt: ['rajarata', 'rajarata university'],
  wbb: ['wayamba', 'wayamba university'],
  sbv: ['sabaragamuwa', 'sabaragamuwa university'],
  uvt: ['uva wellassa', 'uva wellassa university'],
  med: ['medicine', 'biomedical', 'medical'],
  eng: ['engineering', 'software engineering'],
  cs: ['computer science', 'computing', 'information technology'],
  it: ['information technology', 'information systems', 'computing'],
  bio: ['biological', 'biotechnology', 'biosystems'],
};

const calculateSearchRelevance = (item: EvaluatedCourse, query: string): number => {
  const cleanQuery = query.trim().toLowerCase();
  if (!cleanQuery) return 0;

  const courseName = item.courseName.toLowerCase();
  const university = item.university.toLowerCase();
  const uniCode = item.uniCode.toLowerCase();
  const explanation = item.explanation.toLowerCase();
  const medium = (item.mediumOfInstruction || '').toLowerCase();

  let score = 0;

  // Exact phrase match bonuses
  if (courseName === cleanQuery) score += 1000;
  else if (courseName.startsWith(cleanQuery)) score += 500;
  else if (courseName.includes(cleanQuery)) score += 250;

  if (university === cleanQuery) score += 400;
  else if (university.startsWith(cleanQuery)) score += 300;
  else if (university.includes(cleanQuery)) score += 180;

  if (uniCode === cleanQuery) score += 800;
  else if (uniCode.startsWith(cleanQuery)) score += 400;
  else if (uniCode.includes(cleanQuery)) score += 200;

  if (medium.includes(cleanQuery)) score += 90;
  if (explanation.includes(cleanQuery)) score += 50;

  // Status weight (slight boost for eligible courses with close match)
  if (item.status === 'Eligible') score += 15;
  else if (item.status === 'Needs review') score += 5;

  // Token / similarity matching
  const tokens = cleanQuery.split(/\s+/).filter(Boolean);
  let matchedTokensCount = 0;

  for (const rawToken of tokens) {
    const aliasTargets = ALIAS_MAP[rawToken] || [];
    const searchTerms = [rawToken, ...aliasTargets];

    const tokenMatched = searchTerms.some((term) => {
      return (
        courseName.includes(term) ||
        university.includes(term) ||
        uniCode.includes(term) ||
        explanation.includes(term) ||
        medium.includes(term)
      );
    });

    if (tokenMatched) {
      matchedTokensCount += 1;
      score += 120;
    }
  }

  // Bonus when all search keywords match
  if (tokens.length > 1 && matchedTokensCount === tokens.length) {
    score += 400;
  }

  return score;
};

// Helper to highlight matching keywords in text
const highlightText = (text: string, query: string): ReactNode => {
  if (!query.trim() || !text) return text;

  const rawTokens = query.trim().split(/\s+/).filter(Boolean);
  const searchTerms: string[] = [];

  for (const t of rawTokens) {
    searchTerms.push(t);
    if (ALIAS_MAP[t.toLowerCase()]) {
      searchTerms.push(...ALIAS_MAP[t.toLowerCase()]);
    }
  }

  const escaped = searchTerms
    .map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
    .filter(Boolean)
    .join('|');

  if (!escaped) return text;

  const regex = new RegExp(`(${escaped})`, 'gi');
  const parts = text.split(regex);

  return parts.map((part, index) =>
    regex.test(part) ? (
      <mark
        key={index}
        className="bg-amber-100 text-amber-900 rounded px-0.5 font-semibold not-italic"
      >
        {part}
      </mark>
    ) : (
      part
    )
  );
};

export const AlEligibilityPage: FC = () => {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const [searchQuery, updateQuery] = useState('');
  const [activeFilter, updateFilter] = useState<FilterType>('All');
  const [requestedPage, setCurrentPage] = useState<number>(1);
  const { courses, counts, hasResult, isLoading } = useStudentEligibility();

  function setSearchQuery(value: string) {
    updateQuery(value);
    setCurrentPage(1);
  }

  function setActiveFilter(value: FilterType) {
    updateFilter(value);
    setCurrentPage(1);
  }

  const filteredItems = useMemo(() => {
    const trimmedQuery = searchQuery.trim().toLowerCase();
    const tokens = trimmedQuery.split(/\s+/).filter(Boolean);

    const filtered = courses.filter((item) => {
      const matchesFilter =
        activeFilter === 'All' || item.status.toLowerCase() === activeFilter.toLowerCase();

      if (!matchesFilter) return false;
      if (!trimmedQuery) return true;

      const courseName = item.courseName.toLowerCase();
      const university = item.university.toLowerCase();
      const explanation = item.explanation.toLowerCase();
      const uniCode = item.uniCode.toLowerCase();
      const medium = (item.mediumOfInstruction || '').toLowerCase();
      const translated = [getCourseTranslation(item.courseName, t), getUniversityTranslation(item.university, t)].join(' ').toLowerCase();
      const fullText = `${translated} ${courseName} ${university} ${uniCode} ${explanation} ${medium}`;

      // Check direct inclusion
      if (fullText.includes(trimmedQuery)) return true;

      // Check if all tokens match (with alias expansion)
      return tokens.every((token) => {
        const aliases = ALIAS_MAP[token] || [];
        const terms = [token, ...aliases];
        return terms.some((term) => fullText.includes(term));
      });
    });

    if (!trimmedQuery) {
      return filtered.sort((a, b) => compareCutoffDescending(a.cutoff, b.cutoff));
    }

    return filtered.sort((a, b) => {
      const scoreA = calculateSearchRelevance(a, trimmedQuery);
      const scoreB = calculateSearchRelevance(b, trimmedQuery);
      if (scoreB !== scoreA) {
        return scoreB - scoreA;
      }
      return compareCutoffDescending(a.cutoff, b.cutoff);
    });
  }, [activeFilter, searchQuery, courses, t]);

  const totalPages = Math.ceil(filteredItems.length / ITEMS_PER_PAGE);

  const currentPage = Math.min(requestedPage, Math.max(1, totalPages));
  const paginatedItems = useMemo(() => {
    const start = (currentPage - 1) * ITEMS_PER_PAGE;
    return filteredItems.slice(start, start + ITEMS_PER_PAGE);
  }, [filteredItems, currentPage]);

  const getDotColor = (status: EligibilityStatus) => {
    switch (status) {
      case 'Eligible':
        return '#16A34A';
      case 'Needs review':
        return '#EAB308';
      case 'Not eligible':
        return '#DC2626';
      default:
        return '#617668';
    }
  };

  return (
    <AfterAlLayout
      title={t('eligibility.pageTitle')}
      subtitle={t('eligibility.pageSubtitle')}
    >
      <div className="pw-eligibility space-y-6">
        {isLoading ? (
          <div role="status" aria-busy="true" aria-label="Loading course eligibility" className="space-y-6">
            <div className="space-y-3">
              <Skeleton className="h-11 w-full rounded-xl" />
              <div className="flex flex-wrap gap-2">
                <Skeleton className="h-9 w-20 rounded-xl" />
                <Skeleton className="h-9 w-24 rounded-xl" />
                <Skeleton className="h-9 w-28 rounded-xl" />
                <Skeleton className="h-9 w-28 rounded-xl" />
              </div>
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 md:gap-5">
              {Array.from({ length: 6 }, (_, i) => (
                <CardSkeleton key={i} lines={2} />
              ))}
            </div>
          </div>
        ) : !hasResult ? (
          <div className="bg-[#fffdf6] rounded-3xl border border-slate-200/80 shadow-2xs p-10 md:p-14 text-center space-y-4">
            <div className="w-16 h-16 rounded-2xl flex items-center justify-center mx-auto shadow-md shadow-(--pine)/20">
              <Image width={64} height={64} unoptimized src="/images/after-al-logo.png" alt="PathWise Logo" className="w-16 h-16 rounded-2xl object-cover" />
            </div>
            <div className="max-w-md mx-auto">
              <h2 className="text-xl font-bold text-slate-900 font-heading">
                {t('nav.myResults')}</h2>
              <p className="text-sm text-slate-500 mt-2 leading-relaxed">{t('portal.start')}</p>
            </div>
            <div className="pt-2">
              <button
                type="button"
                data-tip-target="enter-results"
                onClick={() => navigate('/after-al/results')}
                className="inline-flex items-center gap-2 px-6 py-3 bg-(--pine) hover:bg-(--ink) text-white rounded-2xl text-sm font-bold shadow-md shadow-(--pine)/20 transition-all cursor-pointer"
              >
                <span>{t('portal.go')}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="space-y-2">
              <div className="relative">
                <Search className="w-4.5 h-4.5 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={t('eligibility.searchPlaceholder')}
                  className="w-full pl-10 pr-10 py-2.5 bg-slate-50 hover:bg-slate-100/80 focus:bg-[#fffdf6] border border-slate-200/90 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-(--pine)/20 focus:border-(--pine) transition-all shadow-2xs"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1 rounded-md transition-colors cursor-pointer"
                    aria-label="Clear search"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              {searchQuery.trim() && (
                <div className="flex items-center justify-between text-xs px-1 text-slate-500">
                  <span className="flex items-center gap-1.5 font-medium">
                    <Sparkles className="w-3.5 h-3.5 text-(--pine)" />
                    {t('portal.records', { count: filteredItems.length })}
                  </span>
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="text-(--pine) hover:underline font-semibold cursor-pointer"
                  >
                    {t('portal.clearSearch')}
                  </button>
                </div>
              )}
            </div>

            <div className="flex items-center gap-2.5 flex-wrap">
              <button
                type="button"
                onClick={() => setActiveFilter('All')}
                className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer ${
                  activeFilter === 'All'
                    ? 'bg-(--pine) text-white shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200/80 border border-slate-200/60'
                }`}
              >
                {t('eligibility.allFilter')} ({counts.all})
              </button>

              <button
                type="button"
                data-tip-target="eligible"
                onClick={() => setActiveFilter('Eligible')}
                className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer ${
                  activeFilter === 'Eligible'
                    ? 'bg-[#166534] text-white shadow-xs ring-2 ring-[#16A34A]'
                    : 'bg-[#DCFCE7] text-[#166534] border border-[#16A34A]/30 hover:bg-[#bbf7d0]'
                }`}
              >
                {t('eligibility.eligibleFilter')} ({counts.eligible})
              </button>

              <button
                type="button"
                onClick={() => setActiveFilter('Needs review')}
                className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer ${
                  activeFilter === 'Needs review'
                    ? 'bg-[#854D0E] text-white shadow-xs ring-2 ring-[#EAB308]'
                    : 'bg-[#FEF9C3] text-[#854D0E] border border-[#EAB308]/40 hover:bg-[#fef08a]'
                }`}
              >
                {t('eligibility.needsReviewLabel')} ({counts.needsReview})
              </button>

              <button
                type="button"
                onClick={() => setActiveFilter('Not eligible')}
                className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer ${
                  activeFilter === 'Not eligible'
                    ? 'bg-[#991B1B] text-white shadow-xs ring-2 ring-[#DC2626]'
                    : 'bg-[#FEE2E2] text-[#991B1B] border border-[#DC2626]/30 hover:bg-[#fecaca]'
                }`}
              >
                {t('eligibility.notEligibleFilter')} ({counts.notEligible})
              </button>
            </div>

            <div className="bg-[#fffdf6] rounded-3xl border border-slate-200/80 shadow-2xs divide-y divide-slate-100 overflow-hidden">
              {filteredItems.length === 0 ? (
                <div className="p-12 text-center">
                  <BookOpen className="w-10 h-10 text-slate-300 mx-auto mb-2" />
                  <p className="text-sm font-semibold text-slate-700">{t('portal.match')}</p>
                  <p className="text-xs text-slate-400 mt-1">{t('portal.clear')}</p>
                </div>
              ) : (
                <>
                  {paginatedItems.map((item) => (
                    <div
                      key={item.id}
                      className="p-4 md:p-7 hover:bg-[#fff4da] transition-all flex flex-col lg:flex-row lg:items-center justify-between gap-4 group cursor-pointer"
                    >
                      <div className="space-y-1.5 flex-1 min-w-0 pr-2">
                        <div className="flex items-center gap-2.5 flex-wrap sm:flex-nowrap">
                          <span
                            className="w-2.5 h-2.5 rounded-full shrink-0"
                            style={{ backgroundColor: getDotColor(item.status) }}
                          />
                          <h3 className="font-extrabold text-slate-900 text-base leading-snug font-heading group-hover:text-(--pine) transition-colors">
                            {highlightText(getCourseTranslation(item.courseName, t), searchQuery)}{' '}
                            <span className="font-normal text-slate-400">—</span>{' '}
                            {highlightText(getUniversityTranslation(item.university, t), searchQuery)}
                          </h3>
                          <SavedCourseButton uniCode={item.uniCode} size="sm" />
                        </div>

                        <p className="text-slate-600 text-sm pl-5 leading-relaxed font-normal">
                          {highlightText(item.explanation, searchQuery)}
                          {handbookPage(item.uniCode) && <a
                            href={`https://www.ugc.ac.lk/downloads/admissions/Handbook_2025_26/student_handbook_english.pdf#page=${handbookPage(item.uniCode)}`}
                            className="ml-2 inline-block font-semibold text-emerald-800 underline underline-offset-2"
                            target="_blank" rel="noopener noreferrer">UGC 2025/26 · PDF {handbookPage(item.uniCode)} ↗</a>}
                        </p>
                      </div>

                      <div className="lg:shrink-0 flex flex-wrap items-center gap-3 lg:gap-6">
                        <div className="lg:w-28 lg:text-right shrink-0">
                          <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                            {t('results.referenceCutoff')}
                          </div>
                          <div className="text-sm md:text-base font-bold text-slate-900 tabular-nums leading-tight">
                            {formatCutoff(item.cutoff)}
                          </div>
                          <div
                            className={`text-xs tabular-nums font-bold ${
                              item.zScoreDiff === null ? 'text-slate-400' : item.zScoreDiff >= 0 ? 'text-[#166534]' : 'text-[#991B1B]'
                            }`}
                          >
                            {formatZScoreDiff(item.zScoreDiff)}
                          </div>
                        </div>

                        <div className="w-32 shrink-0 flex flex-col items-start gap-2">
                          <EligibilityBadge status={item.status} showIcon={true} />
                        </div>
                      </div>
                    </div>
                  ))}

                  {/* Pagination Component */}
                  <Pagination
                    currentPage={currentPage}
                    totalPages={totalPages}
                    totalItems={filteredItems.length}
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
