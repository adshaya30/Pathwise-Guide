'use client';

import { useState, useEffect, useMemo, type FC } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '@/context/AuthContext';
import { QuickGuide } from '@/components/common/QuickGuide';
import { RooLoader } from '@/components/common/RooLoader';
import { Building2, CheckCircle2 } from 'lucide-react';
import { afterAlApiService, type CutoffItem } from '@/services/afterAlApiService';
import { InputField } from '@/components/InputField';
import { SelectField } from '@/components/SelectField';
import { Pagination } from '@/components/Pagination';
import { SRI_LANKA_DISTRICTS } from '@/constants/districts';
import { formatUniversityName, formatDegreeName } from '@/constants/universities';
import { AL_RESULTS_STREAMS, ALL_AL_SUBJECTS, STREAM_SUBJECTS_MAP, getStreamForDegree } from '@/constants/streams';
import { getDistrictTranslation, getStreamTranslation, getSubjectTranslation } from '@/utils/translationHelpers';

const ITEMS_PER_PAGE = 10;

function matchesStream(item: CutoffItem, selected: string) {
  const stream = item.streamName?.trim() || getStreamForDegree(item.degree);
  const name = stream.toLowerCase().replace(/\s+stream$/, '');
  if (['engineering technology', 'biosystems technology', 'bio systems technology'].includes(name)) {
    return selected === 'Technology';
  }
  if (['other', 'other streams', 'general'].includes(name)) return selected === 'Other Stream';
  return name === selected.toLowerCase();
}

export const UgcCutoffExplorerSection: FC = () => {
  const { t } = useTranslation();
  const { user } = useAuth();
  const [selectedDistrict, setSelectedDistrict] = useState<string>('');
  const [selectedStream, setSelectedStream] = useState<string>('');
  const [subjects, setSubjects] = useState(['', '', '']);
  const availableSubjects = selectedStream === 'Other Stream'
    ? ALL_AL_SUBJECTS
    : STREAM_SUBJECTS_MAP[selectedStream] ?? [];
  const validSubjects = new Set(subjects).size === 3
    && subjects.every(subject => availableSubjects.includes(subject));
  const [userZScore, setUserZScore] = useState<string>('');
  const [currentPage, setCurrentPage] = useState<number>(1);

  const [cutoffs, setCutoffs] = useState<CutoffItem[]>([]);
  const [loading, setLoading] = useState<boolean>(false);

  const parsedUserZ = Number(userZScore);
  const validScore = /^-?(?:\d+(?:\.\d{1,4})?|\.\d{1,4})$/.test(userZScore) && Number.isFinite(parsedUserZ);
  const isSelectionComplete = validSubjects && validScore && SRI_LANKA_DISTRICTS.some(d => d === selectedDistrict)
    && AL_RESULTS_STREAMS.some(s => s === selectedStream);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setCutoffs([]);
    setFailed(false);
    setLoading(isSelectionComplete);
    if (!isSelectionComplete) return;
    let active = true;
    const timer = setTimeout(async () => {
      try {
        const data = await afterAlApiService.getCutoffMarks({ district: selectedDistrict, reportErrors: true });
        if (active) setCutoffs(data);
      } catch {
        if (active) setFailed(true);
      } finally {
        if (active) setLoading(false);
      }
    }, 250);
    return () => { active = false; clearTimeout(timer); };
  }, [selectedDistrict, isSelectionComplete]);

  useEffect(() => {
    setCurrentPage(1);
  }, [selectedDistrict, selectedStream, subjects, userZScore]);

  const { filteredCutoffs, year } = useMemo(() => {
    const published = cutoffs.filter(item =>
      item.district?.trim().toLowerCase() === selectedDistrict.toLowerCase()
      && item.degree?.length > 1 && !/---|^:/.test(item.degree)
      && !/---|^:/.test(item.university || '')
      && item.zScore != null && Number(item.zScore) >= -1 && Number(item.zScore) <= 3
      && /^\d{4}(?:[/-](?:\d{2}|\d{4}))?$/.test(item.academicYear?.trim())
    );
    // Treat short and long year labels such as 2025/26 and 2025/2026 as one intake.
    const startYear = (row: CutoffItem) => Number(row.academicYear.trim().slice(0, 4));
    const latest = published.reduce((max, row) => Math.max(max, startYear(row)), 0);
    const current = published.filter(row => startYear(row) === latest);
    return {
      year: current[0]?.academicYear,
      filteredCutoffs: current.filter(row => matchesStream(row, selectedStream))
        .sort((a, b) => Number(b.zScore) - Number(a.zScore)),
    };
  }, [cutoffs, selectedDistrict, selectedStream]);

  const totalPages = Math.ceil(filteredCutoffs.length / ITEMS_PER_PAGE) || 1;

  // Sliced items for current page (10 per page)
  const paginatedCutoffs = useMemo(() => {
    const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
    return filteredCutoffs.slice(startIndex, startIndex + ITEMS_PER_PAGE);
  }, [filteredCutoffs, currentPage]);

  return (
    <section id="cutoff-explorer" className="pw-block">
      <h2 className="pw-title">UGC Cut-Off Marks Explorer</h2>
      <QuickGuide key={user?.id || "visitor"} page="explorer" />
      <div className="pw-filters">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-start">
          {/* District */}
          <SelectField
            label="District *"
            aria-label="District *"
            value={selectedDistrict}
            onChange={(e) => setSelectedDistrict(e.target.value)}
            required
            options={[{ value: '', label: t('results.selectDistrict', 'Select district') },
              ...SRI_LANKA_DISTRICTS.map(value => ({ value, label: getDistrictTranslation(value, t) }))]}
          />

          {/* A/L Stream */}
          <SelectField
            label="A/L Stream *"
            aria-label="A/L Stream *"
            value={selectedStream}
            onChange={(e) => {
              setSelectedStream(e.target.value);
              setSubjects(['', '', '']);
            }}
            required
            options={[{ value: '', label: t('results.selectStream', 'Select stream') },
              ...AL_RESULTS_STREAMS.map(value => ({ value, label: getStreamTranslation(value, t) }))]}
          />

          <InputField
            label="Z-Score *"
            aria-label="Z-Score *"
            required
            inputMode="decimal"
            value={userZScore}
            onChange={(e) => setUserZScore(e.target.value.trim())}
            error={userZScore && !validScore ? t('landing.cutoffScoreError') : undefined}
            aria-invalid={!!userZScore && !validScore}
            placeholder="e.g. 1.7453"
          />

          {selectedStream && subjects.map((subject, index) => {
            const label = t(`results.subject${index + 1}`);
            return (
              <SelectField
                key={index}
                label={`${label} *`}
                aria-label={label}
                required
                value={subject}
                onChange={(event) => {
                  const value = event.target.value;
                  setSubjects(previous => previous.map((old, i) => i === index ? value : old));
                }}
              >
                <option value="">{t('landing.cutoffSelectSubject')}</option>
                {availableSubjects.map(name => (
                  <option key={name} value={name} disabled={subject !== name && subjects.includes(name)}>
                    {getSubjectTranslation(name, t)}
                  </option>
                ))}
              </SelectField>
            );
          })}
        </div>
        {!isSelectionComplete && (
          <div className="pw-cutoff-hint">
            <p aria-live="polite">{selectedStream && !validSubjects
              ? t('landing.cutoffSubjectHint')
              : t('landing.cutoffHint')}</p>
          </div>
        )}
      </div>

      {isSelectionComplete && !loading && !failed && year && (
        <div role="status" className="my-4 px-2 text-sm text-(--ink)">
          <strong>{year} · {getDistrictTranslation(selectedDistrict, t)} · {getStreamTranslation(selectedStream, t)}</strong>
          <p>{filteredCutoffs.filter(item => parsedUserZ >= Number(item.zScore)).length} of {filteredCutoffs.length} cut-offs met. Subject requirements still apply.</p>
        </div>
      )}

      {isSelectionComplete && (
        <div className="mt-6 bg-[#fffbf0] rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          {loading ? (
            <RooLoader label={`Fetching official UGC cut-off records for ${selectedDistrict}...`} />
          ) : failed ? (
            <p role="alert" className="p-5">Could not load cut-offs. Please try again.</p>
          ) : filteredCutoffs.length === 0 ? (
            <div className="py-16 text-center px-4">
              <div className="w-12 h-12 rounded-2xl bg-[#ffebac] text-(--pine) flex items-center justify-center mx-auto mb-3">
                <Building2 className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold text-slate-800">No Official Cut-off Records Found</h3>
              <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
                No official published cutoff records match your selection for {selectedDistrict} in {selectedStream}.
              </p>
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-extrabold uppercase tracking-wider text-slate-500">
                      <th className="py-4 px-6">DEGREE</th>
                      <th className="py-4 px-6">UNIVERSITY</th>
                      <th className="py-4 px-6 text-right">Z-SCORE</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-sm">
                    {paginatedCutoffs.map((item, idx) => {
                      const zVal = item.zScore !== null && item.zScore !== undefined ? Number(item.zScore) : null;
                      const meetsCutoff = zVal !== null && parsedUserZ >= zVal;
                      const fullUniName = formatUniversityName(item.university, item.degree);
                      const cleanDegree = formatDegreeName(item.degree);

                      return (
                        <tr key={item.id || idx} className={`hover:bg-slate-50/70 transition-colors ${zVal !== null && parsedUserZ < zVal ? 'opacity-60' : ''}`}>
                          {/* DEGREE */}
                          <td className="py-4 px-6 font-semibold text-slate-900">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span>{cleanDegree}</span>
                              {zVal !== null && (
                                meetsCutoff ? (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                    <CheckCircle2 className="w-3 h-3" />
                                    Meets cut-off
                                  </span>
                                ) : (parsedUserZ >= zVal - 0.1) ? (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                                    Close Match
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-red-50 text-red-700 border border-red-200">
                                    Below Cut-off
                                  </span>
                                )
                              )}
                            </div>
                          </td>

                          {/* UNIVERSITY (Explicit Full Name) */}
                          <td className="py-4 px-6 text-slate-700 font-medium">
                            <div className="flex items-center gap-1.5">
                              <Building2 className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                              <span>{fullUniName}</span>
                            </div>
                          </td>

                          {/* Z-SCORE */}
                          <td className="py-4 px-6 text-right font-bold text-(--pine) tabular-nums text-base whitespace-nowrap">
                            {zVal !== null ? zVal.toFixed(4) : (
                              item.status?.toUpperCase().includes('NVQ') ? (
                                <span className="inline-block px-2 py-0.5 rounded text-xs font-bold bg-purple-100 text-purple-800 border border-purple-200">
                                  {item.status}
                                </span>
                              ) : (
                                item.status || 'NQC'
                              )
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Pagination Component (10 items per page) */}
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
      )}
    </section>
  );
};
