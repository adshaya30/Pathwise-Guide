'use client';

import { useMemo, type FC, type ReactNode } from 'react';
import { DashboardLayout } from '../common/DashboardLayout';
import { Link, useLocation } from '@/lib/routerCompat';
import { House, ChevronRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { afterAlNavSections } from '@/config/navigationConfigs';
import { useStudentEligibility } from '@/context/StudentEligibilityContext';
import type { NavSection } from '@/types/navigation';

interface AfterAlLayoutProps {
  title?: string;
  subtitle?: string;
  showSearch?: boolean;
  searchPlaceholder?: string;
  onSearchChange?: (query: string) => void;
  showAiChat?: boolean;
  showSidebar?: boolean;
  backHref?: string;
  backLabel?: string;
  onBack?: () => void;
  maxWidthClass?: string;
  children?: ReactNode;
}

export const AfterAlLayout: FC<AfterAlLayoutProps> = ({
  title = 'My A/L Results',
  subtitle,
  showSearch = false,
  searchPlaceholder,
  onSearchChange,
  showAiChat = true,
  showSidebar = true,
  backHref,
  backLabel,
  onBack,
  maxWidthClass,
  children,
}) => {
  const { result, counts, hasResult } = useStudentEligibility();
  const location = useLocation();
  const { t } = useTranslation();

  const sections: NavSection[] = useMemo(() => {
    const eligibleBadge = hasResult && counts.eligible > 0 ? counts.eligible : undefined;

    return afterAlNavSections.map((section) => ({
      ...section,
      items: section.items.map((item) => {
        if (item.path === '/after-al/eligibility' && eligibleBadge !== undefined) {
          return { ...item, badge: eligibleBadge };
        }
        return item;
      }),
    }));
  }, [counts.eligible, hasResult]);

  const routeLabels: Record<string, string> = {
    '/after-al/dashboard': t('nav.dashboard', 'Dashboard'),
    '/after-al/results': t('nav.myResults', 'My A/L Results'),
    '/after-al/eligibility': t('nav.checkEligibility', 'Check Eligibility'),
    '/after-al/courses': t('nav.universityCourses', 'University Courses'),
    '/after-al/compare': t('nav.compareCourses', 'Compare Courses'),
    '/after-al/zscore': t('nav.zscoreInfo', 'Z-Score Info'),
    '/after-al/saved': t('nav.savedCourses', 'Saved Courses'),
    '/after-al/ai': t('nav.pathwiseAi', 'PathWise AI'),
  };
  const currentLabel = routeLabels[location.pathname] || title;
  const isDashboard = location.pathname === '/after-al/dashboard';

  const breadcrumb = showSidebar ? (
    <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-1.5 sm:gap-2.5 text-xs sm:text-sm">
      {isDashboard ? (
        <House className="w-4 h-4 shrink-0 text-slate-500" aria-hidden="true" />
      ) : (
        <Link
          to="/after-al/dashboard"
          aria-label={t('nav.dashboard', 'Dashboard')}
          title={t('nav.dashboard', 'Dashboard')}
          className="shrink-0 p-1 rounded-md text-slate-500 hover:text-[#1b497d] hover:bg-[#e8edf4] transition-colors"
        >
          <House className="w-4 h-4" aria-hidden="true" />
        </Link>
      )}
      <ChevronRight className="w-3.5 h-3.5 text-slate-300 shrink-0" aria-hidden="true" />
      <span aria-current="page" title={currentLabel} className="min-w-0 truncate font-semibold text-slate-900">
        {currentLabel}
      </span>
    </nav>
  ) : undefined;

  return (
    <DashboardLayout
      brandTitle="PathWise"
      portalBadge="After A/L Portal"
      badgeBgColor="text-[#1b497d]"
      themeColor="blue"
      sections={sections}
      showUserProfile={true}
      userStream={result?.stream}
      userYear={result?.examYear}
      title={title}
      subtitle={subtitle}
      breadcrumb={breadcrumb}
      showSearch={showSearch}
      searchPlaceholder={searchPlaceholder}
      onSearchChange={onSearchChange}
      showAiChat={showAiChat}
      showSidebar={showSidebar}
      backHref={backHref}
      backLabel={backLabel}
      onBack={onBack}
      maxWidthClass={maxWidthClass}
    >
      {children}
    </DashboardLayout>
  );
};
