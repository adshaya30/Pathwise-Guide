'use client';
import { artsIssue, artsChoices, artsName, isArts } from '@/utils/arts';
import { ArtsHint } from '@/components/common/ArtsHint';

import { useState, type FC, type FormEvent } from 'react';
import { useNavigate } from '@/lib/routerCompat';
import { useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import {
  RotateCcw,
  Save,
  AlertCircle,
} from 'lucide-react';
import { AfterAlLayout } from '@/components/after-al/AfterAlLayout';
import { afterAlApiService } from '@/services/afterAlApiService';
import { useStudentEligibility } from '@/hooks/useStudentEligibility';
import { studentQueryKeys } from '@/lib/queryKeys';
import { SRI_LANKA_DISTRICTS } from '@/constants/districts';
import { checkStreamOnResultsSheet, resultChoices, AL_RESULTS_STREAMS, STREAM_SUBJECTS_MAP, ALL_AL_SUBJECTS } from '@/constants/streams';
import { ACADEMIC_YEAR_OPTIONS } from '@/constants/academicYears';
import { InputField } from '@/components/InputField';
import { SearchableSelectField, SelectField } from '@/components/SelectField';
import { FormSkeleton } from '@/components/common/skeleton';
import { notify } from '@/lib/notifications';
import { getStreamTranslation, getDistrictTranslation, getSubjectTranslation } from '@/utils/translationHelpers';

const OTHER_STREAM = 'Other Stream';

export const MyAlResultsPage: FC = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { t } = useTranslation();
  const { result: contextResult, isLoading: contextLoading, refresh } = useStudentEligibility();

  const [stream, setStream] = useState('');
  const examYear = ACADEMIC_YEAR_OPTIONS[0];
  const [district, setDistrict] = useState('');

  // Dynamic Subjects & Grades State
  const [subject1, setSubject1] = useState('');
  const [subject1Grade, setSubject1Grade] = useState('');

  const [subject2, setSubject2] = useState('');
  const [subject2Grade, setSubject2Grade] = useState('');

  const [subject3, setSubject3] = useState('');
  const [subject3Grade, setSubject3Grade] = useState('');

  const [englishGrade, setEnglishGrade] = useState(''); // General English
  const [cgtMarks, setCgtMarks] = useState(''); // Common General Test marks (0-100)
  const [zScore, setZScore] = useState('');
  const invalidScore = zScore !== '' && !/^-?(?:[0-9]+(?:[.][0-9]{0,4})?|[.][0-9]{1,4})$/.test(zScore);

  // G.C.E (O/L) Prerequisites State
  const [olEnglish, setOlEnglish] = useState('');
  const [olMathematics, setOlMathematics] = useState('');
  const [olScience, setOlScience] = useState('');
  const [olLanguage, setOlLanguage] = useState(''); // Sinhala / Tamil Language

  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [lastUpdatedTime, setLastUpdatedTime] = useState<string | null>(null);

  const streams = AL_RESULTS_STREAMS;
  const streamSubjectsMap = STREAM_SUBJECTS_MAP;
  const allSubjects = ALL_AL_SUBJECTS;
  const districts = SRI_LANKA_DISTRICTS;
  const gradeOptions = ['A', 'B', 'C', 'S', 'F'];

  const currentSubjects = !stream || stream === OTHER_STREAM
    ? allSubjects
    : (streamSubjectsMap[stream] || []);

  const chosen = [subject1, subject2, subject3];
  const issue = isArts(stream) && artsIssue(chosen);
  const guidance = ({
    'Physical Science': 'physicalHint', 'Biological Science': 'bioHint',
    'Commerce': 'commerceHint', 'Technology': 'techHint',
  } as Record<string,string>)[stream];
  // Filter out subjects already selected in other slots
  const availableSubjects1 = isArts(stream) ? artsChoices(currentSubjects, chosen, 0) : resultChoices(stream, currentSubjects, chosen.filter((_,i) => i !== 0));
  const availableSubjects2 = isArts(stream) ? artsChoices(currentSubjects, chosen, 1) : resultChoices(stream, currentSubjects, chosen.filter((_,i) => i !== 1));
  const availableSubjects3 = isArts(stream) ? artsChoices(currentSubjects, chosen, 2) : resultChoices(stream, currentSubjects, chosen.filter((_,i) => i !== 2));

  // Populate the form from the shared eligibility context (already fetched by
  // StudentEligibilityProvider; avoids a second /results + full engine evaluation per load).
  // React's "adjust state from a previous render" pattern — runs during render, keyed by
  // the saved result's updatedAt so it only syncs when the saved result actually changes.
  const [syncedResultUpdatedAt, setSyncedResultUpdatedAt] = useState<string | null>(null);
  if (contextResult && contextResult.updatedAt !== syncedResultUpdatedAt) {
    setSyncedResultUpdatedAt(contextResult.updatedAt);

    if (contextResult.stream) setStream(isArts(contextResult.stream) ? 'Arts' : contextResult.stream);
    if (contextResult.district) setDistrict(contextResult.district);

    if (contextResult.subject1) setSubject1(isArts(contextResult.stream || "") ? artsName(contextResult.subject1) : contextResult.subject1);
    if (contextResult.subject1Grade) setSubject1Grade(contextResult.subject1Grade);

    if (contextResult.subject2) setSubject2(isArts(contextResult.stream || "") ? artsName(contextResult.subject2) : contextResult.subject2);
    if (contextResult.subject2Grade) setSubject2Grade(contextResult.subject2Grade);

    if (contextResult.subject3) setSubject3(isArts(contextResult.stream || "") ? artsName(contextResult.subject3) : contextResult.subject3);
    if (contextResult.subject3Grade) setSubject3Grade(contextResult.subject3Grade);

    setEnglishGrade(contextResult.englishGrade ?? '');
    setCgtMarks(contextResult.cgtMarks == null ? '' : String(contextResult.cgtMarks));
    if (contextResult.zScore !== undefined && contextResult.zScore !== null) {
      setZScore(String(contextResult.zScore));
    }

    setOlEnglish(contextResult.olEnglish ?? '');
    setOlMathematics(contextResult.olMathematics ?? '');
    setOlScience(contextResult.olScience ?? '');
    setOlLanguage(contextResult.olLanguage ?? '');

    if (contextResult.updatedAt) {
      setLastUpdatedTime(new Date(contextResult.updatedAt).toLocaleDateString(undefined, {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }));
    }
  }

  const handleStreamChange = (newStream: string) => {
    if (newStream === stream) return;
    setStream(newStream);
    setZScore('');
    setErrorMessage(null);
    setSubject1('');
    setSubject2('');
    setSubject3('');
    setSubject1Grade(''); setSubject2Grade(''); setSubject3Grade('');
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    // Validation
    if (!stream) {
      const msg = 'Please select your A/L stream.';
      setErrorMessage(msg);
      notify.warning('Validation Required', { description: msg });
      return;
    }
    if (!district) {
      const msg = 'Please select your examination district.';
      setErrorMessage(msg);
      notify.warning('Validation Required', { description: msg });
      return;
    }
    if (!subject1 || !subject1Grade || !subject2 || !subject2Grade || !subject3 || !subject3Grade) {
      const msg = 'Please select all 3 A/L subjects and their respective grades.';
      setErrorMessage(msg);
      notify.warning('Validation Required', { description: msg });
      return;
    }
    if (issue) {
      setErrorMessage(t('artsRules.' + issue));
      return;
    }
    const parsedZScore = parseFloat(zScore);
    if (invalidScore || !Number.isFinite(parsedZScore)) {
      const msg = t('results.scoreFormat');
      setErrorMessage(msg);
      notify.warning('Invalid Z-Score', { description: msg });
      return;
    }

    setIsSaving(true);
    try {
      const payload = {
        stream,
        examYear,
        district,
        subject1,
        subject1Grade,
        subject2,
        subject2Grade,
        subject3,
        subject3Grade,
        englishGrade: englishGrade || undefined,
        cgtMarks: cgtMarks ? parseInt(cgtMarks, 10) : undefined,
        zScore: parsedZScore,
        olEnglish: olEnglish || undefined,
        olMathematics: olMathematics || undefined,
        olScience: olScience || undefined,
        olLanguage: olLanguage || undefined,
      };

      await afterAlApiService.saveResults(payload);
      window.dispatchEvent(new Event("pathwise:results-saved"));
      setLastUpdatedTime('Just now');
      notify.success('Results Saved & Synchronized!', {
        description: 'Your university admission eligibility has been evaluated.',
      });
      await queryClient.invalidateQueries({ queryKey: studentQueryKeys.afterAl });
      await refresh();
      navigate('/after-al/eligibility');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to save results. Please check your backend connection.';
      setErrorMessage(msg);
      notify.error('Failed to save A/L results', { description: msg });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <AfterAlLayout
      title={t('results.pageTitle')}
      subtitle={t('results.pageSubtitle')}
    >
      <div className="pw-results space-y-6">
        {/* Error Toast */}
        {errorMessage && (
          <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-800 text-sm flex items-center gap-3 animate-in fade-in">
            <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0" />
            <p className="font-semibold">{errorMessage}</p>
          </div>
        )}

        {contextLoading ? (
          <FormSkeleton fields={8} />
        ) : (
          /* Main Results Form Card */
          <form
            onSubmit={handleSubmit}
            className="bg-[#fffdf6] rounded-3xl border border-slate-200/90 shadow-2xs p-6 md:p-8 space-y-7"
        >
          {/* Row 1: Stream, Exam Year & District */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <SelectField
              label={`${t('results.alStream', 'A/L Stream')} *`}
              data-result-field="stream"
              value={stream}
              onChange={(e) => handleStreamChange(e.target.value)}
            >
              {!stream && <option value="" disabled hidden>— {t('results.selectStream', 'Select stream')} —</option>}
              {streams.map((s) => (
                <option key={s} value={s} className="text-slate-900 font-medium">
                  {getStreamTranslation(s, t)}
                </option>
              ))}
            </SelectField>

            <InputField
              label={t('zscore.academicYear')}
              aria-label={t('zscore.academicYear')}
              name="examYear"
              value={examYear}
              readOnly
            />

            <SelectField
              label={`${t('results.district', 'District')} *`}
              data-result-field="district"
              value={district}
              onChange={(e) => setDistrict(e.target.value)}
            >
              {!district && <option value="" disabled hidden>— {t('results.selectDistrict', 'Select district')} —</option>}
              {districts.map((d) => (
                <option key={d} value={d} className="text-slate-900 font-medium">
                  {getDistrictTranslation(d, t)}
                </option>
              ))}
            </SelectField>
          </div>

          {/* Section: SUBJECTS */}
          <div className="pt-2">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                  {t('results.subjectsAndGrades', 'Subjects & Grades')}
                </h3>
              </div>
            </div>

            <div className="space-y-4">
              {isArts(stream) && <ArtsHint selected={chosen} />}
              {guidance && <p role="note" className="text-sm leading-relaxed text-slate-700">
                {t('results.' + guidance)}
              </p>}
              {checkStreamOnResultsSheet(stream, chosen) && (
                <p role="status" className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-950">
                  {t('results.confirmStream')}
                </p>
              )}
              {/* Subject 1 */}
              <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
                <div className="md:col-span-8" data-result-subject="subject1" data-choice={subject1}>
                  <SearchableSelectField
                    optionLabel={option => getSubjectTranslation(option, t)}
                    emptyLabel={t('common.noResults')}
                    label={`${t('results.subject1', 'Subject 1')} *`}
                    value={subject1}
                    options={availableSubjects1}
                    onChange={value => { if (value !== subject1) setSubject1Grade(''); setSubject1(value); }}
                    placeholder={`${t('results.subject1', 'Subject 1')}...`}
                  />
                </div>
                <div className="md:col-span-4">
                  <SelectField
                    label={`${t('results.grade', 'Grade')} *`}
                    data-result-field="subject1Grade"
                    value={subject1Grade}
                    onChange={(e) => setSubject1Grade(e.target.value)}
                  >
                    {!subject1Grade && <option value="" disabled hidden>— {t('results.selectGrade', 'Select grade')} —</option>}
                    {gradeOptions.map((g) => (
                      <option key={g} value={g} className="text-slate-900 font-bold">{g}</option>
                    ))}
                  </SelectField>
                </div>
              </div>

              {/* Subject 2 */}
              <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
                <div className="md:col-span-8" data-result-subject="subject2" data-choice={subject2}>
                  <SearchableSelectField
                    optionLabel={option => getSubjectTranslation(option, t)}
                    emptyLabel={t('common.noResults')}
                    label={`${t('results.subject2', 'Subject 2')} *`}
                    value={subject2}
                    options={availableSubjects2}
                    onChange={value => { if (value !== subject2) setSubject2Grade(''); setSubject2(value); }}
                    placeholder={`${t('results.subject2', 'Subject 2')}...`}
                  />
                </div>
                <div className="md:col-span-4">
                  <SelectField
                    label={`${t('results.grade', 'Grade')} *`}
                    data-result-field="subject2Grade"
                    value={subject2Grade}
                    onChange={(e) => setSubject2Grade(e.target.value)}
                  >
                    {!subject2Grade && <option value="" disabled hidden>— {t('results.selectGrade', 'Select grade')} —</option>}
                    {gradeOptions.map((g) => (
                      <option key={g} value={g} className="text-slate-900 font-bold">{g}</option>
                    ))}
                  </SelectField>
                </div>
              </div>

              {/* Subject 3 */}
              <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
                <div className="md:col-span-8" data-result-subject="subject3" data-choice={subject3}>
                  <SearchableSelectField
                    optionLabel={option => getSubjectTranslation(option, t)}
                    emptyLabel={t('common.noResults')}
                    label={`${t('results.subject3', 'Subject 3')} *`}
                    value={subject3}
                    options={availableSubjects3}
                    onChange={value => { if (value !== subject3) setSubject3Grade(''); setSubject3(value); }}
                    placeholder={`${t('results.subject3', 'Subject 3')}...`}
                  />
                </div>
                <div className="md:col-span-4">
                  <SelectField
                    label={`${t('results.grade', 'Grade')} *`}
                    data-result-field="subject3Grade"
                    value={subject3Grade}
                    onChange={(e) => setSubject3Grade(e.target.value)}
                  >
                    {!subject3Grade && <option value="" disabled hidden>— {t('results.selectGrade', 'Select grade')} —</option>}
                    {gradeOptions.map((g) => (
                      <option key={g} value={g} className="text-slate-900 font-bold">{g}</option>
                    ))}
                  </SelectField>
                </div>
              </div>
            </div>

            {/* General English & Common General Test & Z-Score */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 mt-5">
              <SelectField
                label={t('results.generalEnglish', 'General English Grade')}
                data-result-field="englishGrade"
                value={englishGrade}
                onChange={(e) => setEnglishGrade(e.target.value)}
              >
                <option value="">— {t('results.skipGrade')} —</option>
                {gradeOptions.map((g) => (
                  <option key={g} value={g} className="text-slate-900">{g}</option>
                ))}
                <option value="Not Taken" className="text-slate-900">{t('portal.notTaken')}</option>
              </SelectField>

              <InputField
                label={t('results.cgtMarks', 'Common General Test')}
                type="number"
                min={0}
                max={100}
                data-result-field="cgtMarks"
                value={cgtMarks}
                onChange={(e) => setCgtMarks(e.target.value)}
                placeholder="e.g. 65"
              />

              <InputField
                label={`${t('results.zScore', 'Z-score')} *`}
                type="number"
                step="0.0001"
                data-result-field="zScore"
                value={zScore}
                error={invalidScore ? t('results.scoreFormat') : undefined}
                aria-invalid={invalidScore}
                onChange={(e) => {
                  setZScore(e.target.value);
                  setErrorMessage(null);
                }}
                placeholder={t('results.zScorePlaceholder', 'e.g. 1.7453')}
                required
              />
            </div>
          </div>

          {/* Section: G.C.E (O/L) PREREQUISITES */}
          <div className="pt-4 border-t border-slate-100">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                  {t('results.olRequirements', 'G.C.E (O/L) Requirements')}
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">{t('portal.criteria')}</p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              <SelectField
                label={t('results.olEnglish', 'English')}
                data-result-field="olEnglish"
                value={olEnglish}
                onChange={(e) => setOlEnglish(e.target.value)}
              >
                <option value="">— {t('results.skipGrade')} —</option>
                {gradeOptions.map((g) => (
                  <option key={g} value={g} className="text-slate-900">{g}</option>
                ))}
              </SelectField>

              <SelectField
                label={t('results.olMathematics', 'Mathematics')}
                data-result-field="olMathematics"
                value={olMathematics}
                onChange={(e) => setOlMathematics(e.target.value)}
              >
                <option value="">— {t('results.skipGrade')} —</option>
                {gradeOptions.map((g) => (
                  <option key={g} value={g} className="text-slate-900">{g}</option>
                ))}
              </SelectField>

              <SelectField
                label={t('results.olScience', 'Science')}
                data-result-field="olScience"
                value={olScience}
                onChange={(e) => setOlScience(e.target.value)}
              >
                <option value="">— {t('results.skipGrade')} —</option>
                {gradeOptions.map((g) => (
                  <option key={g} value={g} className="text-slate-900">{g}</option>
                ))}
              </SelectField>

              <SelectField
                label={t('results.olLanguage', 'Language')}
                data-result-field="olLanguage"
                value={olLanguage}
                onChange={(e) => setOlLanguage(e.target.value)}
              >
                <option value="">— {t('results.skipGrade')} —</option>
                {gradeOptions.map((g) => (
                  <option key={g} value={g} className="text-slate-900">{g}</option>
                ))}
              </SelectField>
            </div>
          </div>

          {/* Last Updated Timestamp */}
          {lastUpdatedTime && (
            <div className="text-xs text-slate-400 font-medium">
              {t('portal.updated')}: {lastUpdatedTime}
            </div>
          )}

          {/* Submit Button */}
          <div className="pt-2">
            <button
              data-result-field="save"
              type="submit"
              disabled={invalidScore || isSaving || contextLoading}
              className="w-full py-3.5 bg-(--pine) hover:bg-(--ink) active:bg-(--ink) disabled:opacity-70 text-white font-bold rounded-xl shadow-md shadow-(--pine)/20 hover:shadow-lg hover:shadow-(--pine)/30 transition-all cursor-pointer flex items-center justify-center gap-2 text-sm"
            >
              {isSaving ? (
                <>
                  <RotateCcw className="w-4 h-4 animate-spin" />
                  <span>{t('portal.saving')}</span>
                </>
              ) : (
                <>
                  <Save className="w-4 h-4" />
                  <span>{t('results.saveAndEvaluate')}</span>
                </>
              )}
            </button>
          </div>
        </form>
      )}
    </div>
    </AfterAlLayout>
  );
};
