'use client';

import { useMemo, type FC } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation, Link } from '@/lib/routerCompat';
import { Compass, BookOpen, GraduationCap, Landmark, Bookmark, ArrowLeft, ArrowRight, Building2 } from 'lucide-react';
import { AfterOlLayout } from '../AfterOlLayout';
import { getCourseTranslation, getStreamTranslation, getUniversityTranslation } from '@/utils/translationHelpers';
import { useSavedCourses } from '@/context/SavedCoursesContext';
import { useAcademicCourses, useAcademicUniCodes } from '@/hooks/queries/useAfterOlQueries';
import { SavedCourseButton } from '@/components/common/SavedCourseButton';

export const AfterOlSectionPage: FC = () => {
  const { t } = useTranslation();
  const location = useLocation();
  const path = location.pathname;
  const isSavedPage = path.includes('/saved-courses');

  const { savedCodes } = useSavedCourses();
  const { data: coursesData } = useAcademicCourses(isSavedPage);
  const { data: offerings } = useAcademicUniCodes(isSavedPage);

  const savedCourses = useMemo(() => {
    if (!isSavedPage || !coursesData) return [];
    return savedCodes.flatMap(code => {
      const offering = offerings?.find(item => item.code.trim() === code);
      const course = offering
        ? coursesData.find(item => item.id === offering.courseId)
          ?? coursesData.find(item => item.name === offering.courseName)
        : coursesData.find(item => item.code.trim() === code);
      return course ? [{ course, code, university: offering?.universityName }] : [];
    });
  }, [coursesData, offerings, savedCodes, isSavedPage]);

  let title = 'Explore Pathway';
  let subtitle = 'Explore pathways, subjects, and study choices for Before A/L.';
  let Icon = Compass;
  let description = 'This Before A/L section is currently being updated with verified syllabus and university criteria.';

  if (path.includes('/pathways')) {
    title = 'A/L Path Explorer';
    subtitle = 'Discover all recognized A/L stream routes and their prerequisite requirements.';
    Icon = Compass;
    description = 'Explore how Physical Science, Biological Science, Commerce, Technology, and Arts streams connect to your future degree options.';
  } else if (path.includes('/streams-and-subjects')) {
    title = 'Subject Combinations';
    subtitle = 'Analyze allowed subject baskets and 3-subject combinations for Sri Lankan A/Ls.';
    Icon = BookOpen;
    description = 'Check prerequisite rules, common combinations, and ensure your 3 A/L subjects satisfy state university admission criteria.';
  } else if (path.includes('/course')) {
    title = 'Study Options & Degree Pathways';
    subtitle = 'Compare state universities, external degrees, SLIATE HNDs, and NVQ pathways.';
    Icon = GraduationCap;
    description = 'Understand the differences between UGC state degree quotas, vocational qualifications, and external degree programs.';
  } else if (path.includes('/universities')) {
    title = 'University Explorer (O/L)';
    subtitle = 'Explore Sri Lankan state universities and their affiliated faculties.';
    Icon = Landmark;
    description = 'View faculties of Medicine, Engineering, Computing, Management, and Applied Sciences across 17+ state universities.';
  } else if (isSavedPage) {
    title = t('afterOl.saved.title', 'Saved Courses & Pathways');
    subtitle = t('afterOl.saved.subtitle', 'Review your bookmarked career goals and university degrees.');
    Icon = Bookmark;
    description = 'Your bookmarked pathways and university degree programs appear here for easy comparison.';
  }

  // If this is the Saved Courses page and user has saved courses, display them!
  if (isSavedPage) {
    return (
      <AfterOlLayout title={title} subtitle={subtitle}>
        <div className="font-sans -mt-3 md:-mt-4">
          {savedCourses.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
              {savedCourses.map(({ course: c, code, university }) => (
                <div
                  key={code}
                  className="bg-[#fffbf0] rounded-2xl p-5 border border-slate-200/90 shadow-2xs hover:border-(--pine)/40 hover:shadow-sm transition-all flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between gap-3 mb-2">
                      <h3 className="min-w-0 text-base font-bold text-slate-900 leading-snug">
                        {getCourseTranslation(c.name, t)}
                      </h3>
                      <SavedCourseButton uniCode={code} size="sm" />
                    </div>

                    {university && (
                      <p className="text-sm mb-2">{getUniversityTranslation(university, t)} · {code}</p>
                    )}

                    {c.streamName && (
                      <span className="inline-block px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 text-xs font-semibold mb-3">
                        {getStreamTranslation(c.streamName, t)}
                      </span>
                    )}

                    {c.degreeTitle && (
                      <p className="text-xs text-slate-500 line-clamp-2 mb-4 leading-relaxed">
                        {c.degreeTitle}
                      </p>
                    )}
                  </div>

                  <Link
                    to={`/before-al/universities?courseCode=${c.code}`}
                    className="inline-flex items-center justify-center gap-1.5 w-full px-4 py-2 bg-(--pine) hover:bg-(--ink) text-white text-xs font-bold rounded-xl shadow-xs transition-all cursor-pointer"
                  >
                    <Building2 className="w-3.5 h-3.5" />
                    <span>{t('afterOl.saved.viewOfferings', 'View University Offerings')}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              ))}
            </div>
          ) : (
            <div className="bg-[#fffbf0] rounded-3xl p-10 md:p-14 border border-slate-200/90 shadow-2xs text-center max-w-2xl mx-auto my-8 font-sans">
              <div className="w-16 h-16 rounded-2xl bg-[#ffebac] text-(--pine) flex items-center justify-center mx-auto mb-5 shadow-xs">
                <Bookmark className="w-8 h-8 stroke-[2.2]" />
              </div>

              <div className="inline-block text-xs font-bold text-(--pine) uppercase tracking-wider font-sans mb-2">
                {t('nav.savedCourses', 'Saved Courses')}
              </div>

              <h2 className="text-2xl font-bold text-slate-900 mb-3 font-heading">
                {t('afterOl.saved.noSavedTitle', 'No Bookmarked Courses Yet')}
              </h2>

              <p className="text-sm text-slate-500 leading-relaxed max-w-md mx-auto mb-8">
                {t('afterOl.saved.noSavedDesc', 'Explore degree programmes on the Universities page or Course Explorer and click the Bookmark icon to save them here for quick access.')}
              </p>

              <div className="flex flex-wrap items-center justify-center gap-3">
                <Link
                  to="/before-al/universities"
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-(--pine) hover:bg-(--ink) text-white text-xs font-bold rounded-xl shadow-xs transition-all active:scale-95 cursor-pointer"
                >
                  <Building2 className="w-4 h-4" />
                  <span>{t('nav.universities', 'Explore Universities')}</span>
                </Link>
                <Link
                  to="/before-al/course"
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#fffbf0] border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-bold rounded-xl shadow-xs transition-all active:scale-95 cursor-pointer"
                >
                  <span>{t('afterOl.saved.browseCourses', 'Browse Courses')}</span>
                </Link>
              </div>
            </div>
          )}
        </div>
      </AfterOlLayout>
    );
  }

  return (
    <AfterOlLayout title={title} subtitle={subtitle}>
      <div className="bg-[#fffbf0] rounded-3xl p-10 md:p-14 border border-slate-200/90 shadow-2xs text-center max-w-2xl mx-auto my-8 font-sans">
        <div className="w-16 h-16 rounded-2xl bg-[#ffebac] text-(--pine) flex items-center justify-center mx-auto mb-5 shadow-xs">
          <Icon className="w-8 h-8 stroke-[2.2]" />
        </div>

        <div className="inline-block text-xs font-bold text-(--pine) uppercase tracking-wider font-sans mb-2">
          Before A/L Module
        </div>

        <h2 className="text-2xl font-bold text-slate-900 mb-3 font-heading">
          {title}
        </h2>

        <p className="text-sm text-slate-500 leading-relaxed max-w-md mx-auto mb-8">
          {description}
        </p>

        <div className="flex flex-wrap items-center justify-center gap-3">
          <Link
            to="/before-al/dashboard"
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-(--pine) hover:bg-(--ink) text-white text-xs font-bold rounded-xl shadow-xs transition-all active:scale-95 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Go to Dashboard</span>
          </Link>
          <Link
            to="/before-al/career"
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#fffbf0] border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-bold rounded-xl shadow-xs transition-all active:scale-95 cursor-pointer"
          >
            <span>Change Career Goal</span>
          </Link>
        </div>
      </div>
    </AfterOlLayout>
  );
};
