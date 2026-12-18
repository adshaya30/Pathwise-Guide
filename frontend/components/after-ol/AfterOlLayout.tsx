'use client';

import React, { useState, useEffect, useMemo } from 'react';
import type { FC, ReactNode } from 'react';
import { useLocation } from '@/lib/routerCompat';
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
  children?: ReactNode;
}

export const AfterOlLayout: FC<AfterOlLayoutProps> = ({
  title = 'After O/L Dashboard',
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
  const location = useLocation();
  const [startingPoint, setStartingPoint] = useState<OlStartingPoint>('goal');

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const pathname = location?.pathname || window.location.pathname;
      if (pathname.includes('/after-ol/interest')) {
        setStartingPoint('interests');
        localStorage.setItem('pathwise_ol_starting_point', 'interests');
      } else if (pathname.includes('/after-ol/career')) {
        setStartingPoint('goal');
        localStorage.setItem('pathwise_ol_starting_point', 'goal');
      } else {
        const saved = localStorage.getItem('pathwise_ol_starting_point') as OlStartingPoint;
        if (saved && (saved === 'interests' || saved === 'goal' || saved === 'discover')) {
          setStartingPoint(saved);
        }
      }
    }
  }, [location?.pathname]);

  const dynamicSections = useMemo(() => {
    return getAfterOlNavSections(startingPoint);
  }, [startingPoint]);

  return (
    <DashboardLayout
      brandTitle="PathWise"
      portalBadge="After O/L Portal"
      badgeBgColor="text-[#0D645B]"
      themeColor="teal"
      sections={dynamicSections}
      showUserProfile={true}
      userStream="O/L Pathways"
      userYear="2026"
      title={title}
      subtitle={subtitle}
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
