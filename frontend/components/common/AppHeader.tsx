'use client';

import { useState, useRef, useEffect, type FC, type ReactNode } from 'react';
import { Bell, Menu, LogOut, Search, ArrowLeft } from 'lucide-react';
import { useNavigate } from '@/lib/routerCompat';
import { useAuth } from '@/context/AuthContext';
import { LanguageSelector } from '@/components/common/LanguageSelector';
import { useTranslation } from 'react-i18next';

export interface AppHeaderProps {
  onMenuClick?: () => void;
  title?: string;
  subtitle?: string;
  breadcrumb?: ReactNode;
  portalBadge?: string;
  themeColor?: 'blue' | 'teal' | 'admin';
  showSearch?: boolean;
  searchPlaceholder?: string;
  onSearchChange?: (query: string) => void;
  academicCycle?: string;
  actions?: ReactNode;
  backHref?: string;
  backLabel?: string;
  onBack?: () => void;
}

export const AppHeader: FC<AppHeaderProps> = ({
  onMenuClick,
  title = 'Dashboard',
  subtitle,
  breadcrumb,
  portalBadge: _portalBadge,
  themeColor = 'blue',
  showSearch = false,
  searchPlaceholder = 'Search degrees, universities, subjects...',
  onSearchChange,
  academicCycle,
  actions,
  backHref,
  backLabel,
  onBack,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const userMenuRef = useRef<HTMLDivElement>(null);
  const notificationRef = useRef<HTMLDivElement>(null);
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { t } = useTranslation();
  const accent = themeColor === 'teal' ? 'text-[#0D645B] bg-[#E6F5F2] border-[#B3E5DC]' : themeColor === 'admin' ? 'text-[#2563eb] bg-blue-50 border-blue-200' : 'text-[#1b497d] bg-[#e8edf4] border-[#1b497d]/20';
  const focus = themeColor === 'teal' ? 'focus:ring-teal-500/20 focus:border-teal-600' : themeColor === 'admin' ? 'focus:ring-blue-500/20 focus:border-blue-500' : 'focus:ring-[#1b497d]/20 focus:border-[#1b497d]';

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (userMenuRef.current && !userMenuRef.current.contains(event.target as Node)) {
        setShowUserMenu(false);
      }
      if (notificationRef.current && !notificationRef.current.contains(event.target as Node)) {
        setShowNotifications(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const handleSignOut = async () => {
    await logout();
    navigate('/login');
  };

  const handleSearch = (val: string) => {
    setSearchQuery(val);
    if (onSearchChange) {
      onSearchChange(val);
    }
  };

  const handleBack = () => {
    if (onBack) {
      onBack();
    } else if (typeof window !== 'undefined' && window.history.state?.idx > 0) {
      window.history.back();
    } else if (backHref) {
      navigate(backHref);
    } else {
      navigate('/');
    }
  };

  const userDisplayName = user?.fullName || 'Student';
  const emailDisplay = user?.email || '';
  const initials = userDisplayName
    .split(' ')
    .map((n) => n[0])
    .join('')
    .substring(0, 2)
    .toUpperCase() || 'PW';

  return (
    <header className="bg-white border-b border-slate-200/80 px-2 sm:px-4 md:px-8 min-h-[64px] py-2 flex items-center justify-between sticky top-0 z-20 gap-2 md:gap-6 flex-shrink-0">
      {/* Title & Mobile Toggle / Back Button */}
      <div className="flex items-center gap-1 sm:gap-3.5 min-w-0 flex-1">
        {backHref || onBack ? (
          <button
            type="button"
            onClick={handleBack}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 sm:px-3 sm:py-2 -ml-2 rounded-xl text-slate-700 hover:text-slate-900 hover:bg-slate-100 border border-slate-200/90 transition-all cursor-pointer text-xs font-bold shadow-2xs group"
            aria-label="Back to page"
            title={backLabel ? `Back to ${backLabel}` : 'Back to previous page'}
          >
            <ArrowLeft className="w-4 h-4 stroke-[2.5] text-slate-600 group-hover:text-slate-900 group-hover:-translate-x-0.5 transition-transform" />
            <span className="hidden sm:inline font-sans">{backLabel || 'Back'}</span>
          </button>
        ) : onMenuClick ? (
          <button
            onClick={onMenuClick}
            className="lg:hidden p-2 rounded-lg text-slate-500 hover:bg-slate-100 focus:outline-none cursor-pointer"
            aria-label="Open menu"
          >
            <Menu className="w-5 h-5" />
          </button>
        ) : null}
        <div className={breadcrumb ? 'min-w-0 flex-1' : 'min-w-0'}>
          {breadcrumb ? (
            <>
              <h1 className="sr-only">{title}</h1>
              {subtitle && <p className="sr-only">{subtitle}</p>}
              {breadcrumb}
            </>
          ) : (
            <>
              <div className="flex items-center gap-2.5">
                <h1 className="text-sm sm:text-xl font-bold text-slate-900 truncate font-heading">{title}</h1>
              </div>
              {subtitle && (
                <p className="text-xs text-slate-500 truncate hidden sm:block mt-0.5">{subtitle}</p>
              )}
            </>
          )}
        </div>
      </div>

      {/* Optional Center Search Bar */}
      {showSearch && (
        <div className="flex-1 max-w-2xl hidden lg:block">
          <div className="relative">
            <Search className="w-4.5 h-4.5 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => handleSearch(e.target.value)}
              placeholder={searchPlaceholder}
              className={`w-full pl-10 pr-4 py-2.5 bg-slate-50 hover:bg-slate-100/80 focus:bg-white border border-slate-200/90 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 ${focus} transition-all shadow-2xs`}
            />
          </div>
        </div>
      )}

      {/* Right Actions, Badge, Notifications & User Menu */}
      <div className="flex items-center gap-1 sm:gap-3 shrink-0">
        {academicCycle && (
          <span className={`hidden lg:inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold border ${accent}`}>
            {academicCycle}
          </span>
        )}

        {actions}

        {/* Multilingual Selector */}
        <LanguageSelector themeColor={themeColor} />

        {/* Notification Bell */}
        <div className="relative hidden sm:block" ref={notificationRef}>
          <button
            onClick={() => setShowNotifications(!showNotifications)}
            className="p-2 text-slate-500 hover:text-slate-700 hover:bg-slate-100 rounded-xl transition-colors relative cursor-pointer"
            aria-label="Notifications"
          >
            <Bell className="w-5 h-5" />
            <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full ring-2 ring-white"></span>
          </button>

          {showNotifications && (
            <div className="absolute right-0 mt-2 w-72 bg-white rounded-2xl shadow-xl border border-slate-100 p-4 z-30 animate-in fade-in zoom-in-95 duration-150">
              <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                <span className="text-xs font-bold text-slate-900 uppercase">Alerts</span>
                <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-bold ${accent}`}>New Cutoffs</span>
              </div>
              <div className="py-3 text-xs text-slate-600">
                <div className="font-semibold text-slate-800">UGC Cutoffs 2026 Updated</div>
                <div className="text-slate-400 mt-0.5">Physical Science and Engineering cutoffs are now available.</div>
              </div>
            </div>
          )}
        </div>

        {/* User Profile Menu */}
        <div className="relative" ref={userMenuRef}>
          <button
            onClick={() => setShowUserMenu(!showUserMenu)}
            className="flex items-center gap-2 cursor-pointer focus:outline-none"
            aria-label="User profile"
          >
            <div
              className={`w-9 h-9 rounded-full ${
                themeColor === 'teal'
                  ? 'bg-[#0D645B] shadow-[#0D645B]/25'
                  : themeColor === 'admin'
                  ? 'bg-[#2563eb] shadow-[#2563eb]/25'
                  : 'bg-[#1b497d] shadow-[#1b497d]/20'
              } text-white font-bold text-xs flex items-center justify-center shadow-md`}
            >
              {initials}
            </div>
          </button>

          {showUserMenu && (
            <div className="absolute right-0 mt-2 w-56 bg-white rounded-2xl shadow-xl border border-slate-100 py-1.5 z-30 animate-in fade-in zoom-in-95 duration-150">
              <div className="px-4 py-2.5 border-b border-slate-100">
                <p className="text-xs font-bold text-slate-900 truncate">{userDisplayName}</p>
                <p className="text-[10px] text-slate-400 font-medium truncate">{emailDisplay}</p>
              </div>

              <button
                onClick={handleSignOut}
                className="w-full text-left px-4 py-2 text-xs text-red-600 hover:bg-red-50 flex items-center gap-2 font-medium transition-colors cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                {t('common.signOut')}
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
