'use client';

import { useState, type FC, type ReactNode } from 'react';
import { Outlet } from '@/lib/routerCompat';
import { AppSidebar } from './AppSidebar';
import { AppHeader } from './AppHeader';
import { FloatingChatWidget } from '../chat/FloatingChatWidget';
import type { NavItem, NavSection } from '@/types/navigation';

export interface DashboardLayoutProps {
  brandTitle?: string;
  brandLogo?: string;
  portalBadge?: string;
  badgeBgColor?: string;
  themeColor?: 'blue' | 'teal' | 'admin';
  sections?: NavSection[];
  navItems?: NavItem[];
  bottomNavItems?: NavItem[];
  portalSwitch?: { to: string; label: string };
  showUserProfile?: boolean;
  userStream?: string;
  userYear?: string;
  title?: string;
  subtitle?: string;
  breadcrumb?: ReactNode;
  showSearch?: boolean;
  searchPlaceholder?: string;
  onSearchChange?: (query: string) => void;
  academicCycle?: string;
  actions?: ReactNode;
  showAiChat?: boolean;
  maxWidthClass?: string;
  showSidebar?: boolean;
  backHref?: string;
  backLabel?: string;
  onBack?: () => void;
  children?: ReactNode;
}

export const DashboardLayout: FC<DashboardLayoutProps> = ({
  brandTitle = 'PathWise',
  brandLogo,
  portalBadge = 'Portal',
  badgeBgColor,
  themeColor = 'blue',
  sections,
  navItems,
  bottomNavItems,
  portalSwitch,
  showUserProfile = false,
  userStream,
  userYear,
  title = 'Dashboard',
  subtitle,
  breadcrumb,
  showSearch = false,
  searchPlaceholder,
  onSearchChange,
  academicCycle,
  actions,
  showAiChat = false,
  maxWidthClass,
  showSidebar = true,
  backHref,
  backLabel,
  onBack,
  children,
}) => {
  const [isMobileOpen, setIsMobileOpen] = useState(false);

  return (
    <div data-portal-theme={themeColor} className="flex h-dvh bg-[#F8FAFC] overflow-hidden relative">
      <a href="#portal-main" className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-[100] focus:bg-white focus:p-3 focus:rounded-lg">Skip to main content</a>
      {/* Reusable Sidebar (hidden when showSidebar is false) */}
      {showSidebar && (
        <AppSidebar
          brandTitle={brandTitle}
          brandLogo={brandLogo}
          portalBadge={portalBadge}
          badgeBgColor={badgeBgColor}
          themeColor={themeColor}
          sections={sections}
          navItems={navItems}
          bottomNavItems={bottomNavItems}
          portalSwitch={portalSwitch}
          showUserProfile={showUserProfile}
          userStream={userStream}
          userYear={userYear}
          isMobileOpen={isMobileOpen}
          onCloseMobile={() => setIsMobileOpen(false)}
        />
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-y-auto overflow-x-hidden">
        <AppHeader
          onMenuClick={showSidebar ? () => setIsMobileOpen(true) : undefined}
          title={title}
          subtitle={subtitle}
          breadcrumb={breadcrumb}
          portalBadge={portalBadge}
          themeColor={themeColor}
          showSearch={showSearch}
          searchPlaceholder={searchPlaceholder}
          onSearchChange={onSearchChange}
          academicCycle={academicCycle}
          actions={actions}
          backHref={backHref}
          backLabel={backLabel}
          onBack={onBack}
        />
        <main id="portal-main" tabIndex={-1} className={`flex-1 min-w-0 p-3 sm:p-4 md:p-6 w-full mx-auto pb-20 ${maxWidthClass || 'max-w-[1550px]'}`}>
          {children || <Outlet />}
        </main>
      </div>

      {/* Floating AI Assistant Chat Widget (if enabled) */}
      {showAiChat && <FloatingChatWidget themeColor={themeColor} />}
    </div>
  );
};
