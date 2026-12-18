'use client';

import { useState, useSyncExternalStore, type FC } from 'react';
import { Link } from '@/lib/routerCompat';
import { ArrowRight, Binoculars, BookOpen, Bookmark, ChevronRight, GraduationCap, Layers, Sparkles, Target } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { AfterOlLayout } from '../AfterOlLayout';
import { useAuth } from '@/context/AuthContext';
import { useSavedCourses } from '@/hooks/useSavedCourses';
import { useAcademicCourses, useAcademicStreams } from '@/hooks/queries/useAfterOlQueries';
import { getCourseTranslation, getStreamTranslation } from '@/utils/translationHelpers';

interface Journey {
  startingPoint: string;
  courseCode: string;
  courseName: string;
  stream: string;
  subjects: string[];
}

const emptyJourney: Journey = { startingPoint: '', courseCode: '', courseName: '', stream: '', subjects: [] };
const emptySnapshot = JSON.stringify(emptyJourney);
function readJourney() {
  try {
    const stored = localStorage.getItem('pathwise_ol_selected_subjects');
    let subjects: string[] = [];
    try {
      const parsed: unknown = JSON.parse(stored || '[]');
      if (Array.isArray(parsed)) subjects = parsed.filter((value): value is string => typeof value === 'string' && !!value.trim());
    } catch { /* Ignore invalid stored selections. */ }
    return JSON.stringify({
      startingPoint: localStorage.getItem('pathwise_ol_starting_point') || '',
      courseCode: localStorage.getItem('pathwise_ol_selected_course_code') || '',
      courseName: localStorage.getItem('pathwise_ol_selected_course_name') || '',
      stream: localStorage.getItem('pathwise_ol_selected_stream') || '',
      subjects: [...new Set(subjects)].slice(0, 3),
    });
  } catch {
    return emptySnapshot;
  }
}

function subscribeJourney(callback: () => void) {
  window.addEventListener('storage', callback);
  window.addEventListener('focus', callback);
  return () => {
    window.removeEventListener('storage', callback);
    window.removeEventListener('focus', callback);
  };
}

const panel = 'rounded-2xl border border-slate-200 bg-[#fffbf0] p-5 sm:p-6 shadow-xs';
const primaryButton = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-(--pine) px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-(--ink) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--pine)';
const outlineButton = 'inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-(--pine) px-4 py-2 text-sm font-semibold text-(--pine) transition-colors hover:bg-[#fff0c7] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--pine)';

export const AfterOlDashboardPage: FC = () => {
  const { user } = useAuth();
  const { t } = useTranslation();
  const { savedCount, isLoading: savedLoading, error: savedError } = useSavedCourses();
  const snapshot = useSyncExternalStore(subscribeJourney, readJourney, () => emptySnapshot);
  const journey: Journey = JSON.parse(snapshot);
  const [whatIfStream, setWhatIfStream] = useState('');
  const { data: streams, isPending: streamsLoading, isError: streamsError } = useAcademicStreams();
  const hasCareer = journey.startingPoint !== 'interests' && Boolean(journey.courseCode || journey.courseName);
  const { data: courses } = useAcademicCourses(hasCareer && Boolean(journey.courseCode));
  const chosenCourse = courses?.find(course => course.code === journey.courseCode);
  const career = hasCareer ? getCourseTranslation(chosenCourse?.name || journey.courseName, t) : '';
  const stream = getStreamTranslation(journey.stream, t);
  const selectedCount = journey.subjects.length;
  const d = (key: string, fallback: string) => t('afterOl.dashboard.' + key, fallback);
  const notSelected = d('notSelected', 'Not selected');
  const careerHref = '/before-al/career';
  const interestsHref = '/before-al/interest';
  const subjectHref = journey.courseCode && hasCareer
    ? '/before-al/streams-and-subjects?' + new URLSearchParams({ courseCode: journey.courseCode }).toString()
    : careerHref;
  const coursesParams = new URLSearchParams({ stream: journey.stream, subjects: journey.subjects.join(',') });
  if (hasCareer && journey.courseCode) coursesParams.set('courseCode', journey.courseCode);
  else coursesParams.set('explore', '1');
  const coursesHref = '/before-al/course?' + coursesParams.toString();
  const continueHref = journey.stream && selectedCount === 3 ? coursesHref
    : hasCareer ? subjectHref : journey.startingPoint === 'interests' ? interestsHref : careerHref;
  const whatIfHref = '/before-al/course?' + new URLSearchParams({ stream: whatIfStream, explore: '1' }).toString();
  const savedLabel = savedError ? d('unavailable', 'Unavailable') : savedLoading ? '…' : String(savedCount);
  const planRows = [
    { Icon: Target, label: d('careerGoal', 'Career goal'), value: career || notSelected },
    { Icon: Layers, label: d('stream', 'Stream'), value: stream || notSelected },
    { Icon: BookOpen, label: d('subjects', 'Subjects'), value: t('afterOl.dashboard.subjectsSelected', { count: selectedCount, defaultValue: '{{count}} selected' }) },
    { Icon: Bookmark, label: t('nav.savedCourses', 'Saved Courses'), value: savedLabel },
  ];
  const roadmap = [
    { Icon: Target, label: career || d('chooseCareer', 'Choose career'), href: careerHref },
    { Icon: Layers, label: stream || d('chooseStream', 'Choose stream'), href: hasCareer ? subjectHref : interestsHref },
    { Icon: BookOpen, label: d('threeSubjects', '3 A/L Subjects'), href: hasCareer ? subjectHref : interestsHref },
    { Icon: GraduationCap, label: d('exploreDegrees', 'Explore Degrees'), href: journey.stream && selectedCount === 3 ? coursesHref : continueHref },
  ];
  const displayName = user?.fullName?.trim().split(/\s+/)[0];

  return (
    <AfterOlLayout title={t('nav.dashboard', 'Dashboard')}>
      <div className="space-y-5 font-sans pb-20">
        <header>
          <h1 className="font-heading text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">{d('title', 'Plan your A/L journey')}</h1>
          <p className="mt-1 text-sm text-slate-600 sm:text-base">{d('subtitle', 'Explore the pathways that fit your future.')}</p>
        </header>

        <div className="grid gap-5 xl:grid-cols-[1.8fr_1fr]">
          <section className="relative isolate flex min-h-[240px] flex-col justify-center overflow-hidden rounded-2xl pw-plan-hero bg-(--pine) p-6 text-white sm:p-8">
            <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 right-0 hidden w-[40%] bg-contain bg-right-bottom bg-no-repeat md:block"
            style={{ backgroundImage: 'url(/roo/reader.webp)', maskImage: 'linear-gradient(to right, transparent, black 14%)' }} />
            <div className="relative max-w-lg md:max-w-[62%] [overflow-wrap:anywhere]">
              <h2 className="font-heading text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl">
                {displayName ? t('afterOl.dashboard.welcomeName', { name: displayName, defaultValue: 'Welcome back, {{name}}!' }) : d('welcome', 'Welcome back!')}
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-(--paper) sm:text-base">{d('welcomeDescription', 'Find the right A/L pathway for your future.')}</p>
              <Link to={continueHref} className="mt-6 inline-flex min-h-11 items-center gap-2 rounded-lg bg-(--gold) px-4 py-2.5 text-sm font-bold text-(--ink) hover:bg-[#ffdd76] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">
                {d('continueExploring', 'Continue exploring')} <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
              </Link>
            </div>
          </section>

          <section className={panel}>
            <h2 className="font-heading text-xl font-bold text-slate-900">{d('myPlan', 'My A/L Plan')}</h2>
            <dl className="mt-2 divide-y divide-slate-200">
              {planRows.map(({ Icon, label, value }) => (
                <div key={label} className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] items-center gap-3 py-3 last:pb-0">
                  <dt className="flex min-w-0 items-center gap-2 text-sm text-slate-700"><Icon className="h-5 w-5 shrink-0 text-(--pine)" aria-hidden="true" /><span>{label}</span></dt>
                  <dd className="break-words text-sm font-semibold text-slate-900">{value}</dd>
                </div>
              ))}
            </dl>
          </section>
        </div>

        <div className="grid gap-5 xl:grid-cols-[2.2fr_1fr]">
          <section className={panel}>
            <h2 className="font-heading text-xl font-bold text-slate-900">{d('roadmap', 'My Career Roadmap')}</h2>
            <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {roadmap.map(({ Icon, label, href }, index) => (
                <div key={index} className="relative min-w-0">
                  <Link to={href} className="flex h-full min-h-[72px] items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm font-semibold text-slate-900 hover:border-(--gold) hover:bg-[#fff0c7] focus-visible:outline-2 focus-visible:outline-(--pine)">
                    <Icon className="h-6 w-6 shrink-0 text-(--pine)" aria-hidden="true" /><span className="min-w-0 break-words">{label}</span>
                  </Link>
                  {index < roadmap.length - 1 && <ArrowRight className="absolute -right-3 top-1/2 z-10 hidden h-3 w-3 -translate-y-1/2 text-(--pine) lg:block" aria-hidden="true" />}
                </div>
              ))}
            </div>
            <div className="mt-5 flex justify-end"><Link to={continueHref} className={primaryButton}>{d('viewPathway', 'View pathway')} <ArrowRight className="h-4 w-4" aria-hidden="true" /></Link></div>
          </section>

          <section className="rounded-2xl border border-(--line) bg-[#fff0c7] p-5 sm:p-6">
            <h2 className="font-heading text-xl font-bold text-slate-900">{d('whatIf', 'What-if Explorer')}</h2>
            <label htmlFor="what-if-stream" className="sr-only">{d('chooseStream', 'Choose stream')}</label>
            <select id="what-if-stream" value={whatIfStream} onChange={event => setWhatIfStream(event.target.value)} disabled={streamsLoading || streamsError}
              className="mt-5 min-h-11 w-full rounded-lg border border-slate-300 bg-[#fffbf0] px-3 text-sm font-medium text-slate-900 focus:border-(--pine) focus:outline-none focus:ring-2 focus:ring-(--gold)">
              <option value="">{streamsLoading ? d('loadingStreams', 'Loading streams…') : streamsError ? d('unavailable', 'Unavailable') : d('chooseStream', 'Choose stream')}</option>
              {streams?.map(item => <option key={item.id} value={item.name}>{getStreamTranslation(item.name, t)}</option>)}
            </select>
            {whatIfStream ? <Link to={whatIfHref} className={primaryButton + ' mt-4 w-full'}>{d('explorePossibilities', 'Explore possibilities')} <ArrowRight className="h-4 w-4" aria-hidden="true" /></Link>
              : <button type="button" disabled className={primaryButton + ' mt-4 w-full cursor-not-allowed opacity-50'}>{d('explorePossibilities', 'Explore possibilities')} <ArrowRight className="h-4 w-4" aria-hidden="true" /></button>}
          </section>
        </div>

        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-[1.2fr_1.2fr_0.9fr]">
          <section className={panel + ' flex items-start gap-4'}>
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#ffebac] text-(--pine)"><Binoculars className="h-6 w-6" aria-hidden="true" /></div>
            <div className="min-w-0 flex-1">
              <h2 className="font-heading text-lg font-bold text-slate-900">{d('discoverInterests', 'Discover your interests')}</h2>
              <p className="mt-1 text-sm leading-relaxed text-slate-600">{d('interestsDescription', 'Find out your interests and see matching career paths.')}</p>
              <Link to={interestsHref} className={outlineButton + ' mt-4'}>{d('exploreInterests', 'Explore interests')} <ArrowRight className="h-4 w-4" aria-hidden="true" /></Link>
            </div>
          </section>

          <section className={panel + ' flex items-start gap-4'}>
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#ffebac] text-(--pine)"><Sparkles className="h-6 w-6" aria-hidden="true" /></div>
            <div className="min-w-0 flex-1">
              <h2 className="font-heading text-lg font-bold text-slate-900">PathWise AI</h2>
              <p className="mt-1 text-sm leading-relaxed text-slate-600">{d('aiDescription', 'Get personalized guidance on A/L subjects, careers, degrees and more.')}</p>
              <Link to="/before-al/pathwise-ai" className={outlineButton + ' mt-4'}>{d('askQuestion', 'Ask a question')} <ArrowRight className="h-4 w-4" aria-hidden="true" /></Link>
            </div>
          </section>

          <Link to="/before-al/saved-courses" className={panel + ' flex items-start gap-4 transition-colors hover:border-(--gold) hover:bg-[#fff0c7]/40 focus-visible:outline-2 focus-visible:outline-(--pine) md:col-span-2 xl:col-span-1'}>
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#ffebac] text-(--pine)"><Bookmark className="h-6 w-6" aria-hidden="true" /></div>
            <div className="min-w-0 flex-1">
              <h2 className="font-heading text-lg font-bold text-slate-900">{t('nav.savedCourses', 'Saved Courses')}</h2>
              <p className="mt-1 text-sm text-slate-600">{savedError ? d('unavailable', 'Unavailable') : savedLoading ? d('loading', 'Loading…') : t('afterOl.dashboard.coursesSaved', { count: savedCount, defaultValue: '{{count}} courses saved' })}</p>
            </div>
            <ChevronRight className="mt-2 h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </AfterOlLayout>
  );
};
