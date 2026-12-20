'use client';

import React, { useState, useEffect, useMemo } from 'react';
import type { FC, ReactNode } from 'react';
import { Link, useLocation } from '@/lib/routerCompat';
import { House, ChevronRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { DashboardLayout } from '../common/DashboardLayout';
import { getAfterOlNavSections, OlStartingPoint } from '@/config/navigationConfigs';

interface AfterOlLayoutProps {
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
  startingPointOverride?: OlStartingPoint;
  children?: ReactNode;
}

export const AfterOlLayout: FC<AfterOlLayoutProps> = ({
  title = 'Before A/L Dashboard',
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
  startingPointOverride,
  children,
}) => {
  const location = useLocation();
  const { t } = useTranslation();
  const [startingPoint, setStartingPoint] = useState<OlStartingPoint>('goal');

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const pathname = location?.pathname || window.location.pathname;
      if (startingPointOverride) {
        setStartingPoint(startingPointOverride);
        localStorage.setItem('pathwise_ol_starting_point', startingPointOverride);
      } else if (pathname.includes('/before-al/interest')) {
        setStartingPoint('interests');
        localStorage.setItem('pathwise_ol_starting_point', 'interests');
      } else if (pathname.includes('/before-al/career')) {
        setStartingPoint('goal');
        localStorage.setItem('pathwise_ol_starting_point', 'goal');
      } else {
        const saved = localStorage.getItem('pathwise_ol_starting_point') as OlStartingPoint;
        if (saved && (saved === 'interests' || saved === 'goal' || saved === 'discover')) {
          setStartingPoint(saved);
        }
      }
    }
  }, [location?.pathname, startingPointOverride]);

  const effectiveStartingPoint = startingPointOverride ?? startingPoint;
  const dynamicSections = useMemo(() => {
    return getAfterOlNavSections(effectiveStartingPoint);
  }, [effectiveStartingPoint]);

  const routeLabels: Record<string, string> = {
    '/before-al/dashboard': t('nav.dashboard', 'Dashboard'),
    '/before-al/career': t('nav.career', 'Career'),
    '/before-al/interest': t('portal.interest'),
    '/before-al/streams-and-subjects': t('nav.streamsAndSubjects', 'Streams & Subjects'),
    '/before-al/course': t('portal.course'),
    '/before-al/universities': t('nav.universities', 'Universities'),
    '/before-al/saved-courses': t('nav.savedCourses', 'Saved Courses'),
    '/before-al/pathwise-ai': t('nav.pathwiseAi', 'PathWise AI'),
  };
  const currentLabel = routeLabels[location.pathname] || title;
  const isDashboard = location.pathname === '/before-al/dashboard';
  const showCareerCrumb = location.pathname === '/before-al/streams-and-subjects' && effectiveStartingPoint === 'goal';

  const breadcrumb = showSidebar ? (
    <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-1.5 sm:gap-2.5 text-base sm:text-lg font-semibold">
      {isDashboard ? (
        <House className="w-4 h-4 shrink-0 text-slate-500" aria-hidden="true" />
      ) : (
        <Link
          to="/before-al/dashboard"
          aria-label={t('nav.dashboard', 'Dashboard')}
          title={t('nav.dashboard', 'Dashboard')}
          className="shrink-0 p-1 rounded-md text-slate-500 hover:text-(--pine) hover:bg-[#ffebac] transition-colors"
        >
          <House className="w-4 h-4" aria-hidden="true" />
        </Link>
      )}
      <ChevronRight className="w-3.5 h-3.5 text-slate-300 shrink-0" aria-hidden="true" />
      {showCareerCrumb && (
        <>
          <Link to="/before-al/career" className="hidden sm:block shrink-0 text-slate-500 hover:text-(--pine) transition-colors">
            {t('nav.career', 'Career')}
          </Link>
          <ChevronRight className="hidden sm:block w-3.5 h-3.5 text-slate-300 shrink-0" aria-hidden="true" />
        </>
      )}
      <span aria-current="page" title={currentLabel} className="min-w-0 truncate font-semibold text-slate-900">
        {currentLabel}
      </span>
    </nav>
  ) : undefined;

  return (
    <DashboardLayout
      brandTitle="PathWise"
      portalBadge="Before A/L Portal"
      badgeBgColor="text-(--pine)"
      themeColor="teal"
      sections={dynamicSections}
      portalSwitch={{ to: '/after-al/results', label: t('nav.switchToAfterAl') }}
      showUserProfile={true}
      userStream="O/L Pathways"
      userYear="2026"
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
