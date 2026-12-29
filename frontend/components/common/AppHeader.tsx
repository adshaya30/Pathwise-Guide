'use client';

import { useState, useRef, useEffect, type FC, type ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { QuickGuide, guideFor, guideText } from './QuickGuide';
import { NotificationBell } from './NotificationBell';
import { Menu, LogOut, Search, ArrowLeft } from 'lucide-react';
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
  const userMenuRef = useRef<HTMLDivElement>(null);
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { t, i18n } = useTranslation();
  const path = usePathname();
  const guide = user?.role === 'USER' && themeColor !== 'admin' ? guideFor(path || '') : undefined;
  const [replay, setReplay] = useState(0);
  useEffect(() => { setReplay(0); }, [path, user?.id]);
  const accent = 'text-(--pine) bg-[#ffebac] border-(--line)';
  const focus = 'focus:ring-(--pine)/20 focus:border-(--pine)';

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (userMenuRef.current && !userMenuRef.current.contains(event.target as Node)) {
        setShowUserMenu(false);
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
    <>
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
        <LanguageSelector variant="globe" themeColor={themeColor} />

        {user && themeColor !== 'admin' && (
          <NotificationBell key={user.id} userId={user.id} portal={themeColor === 'teal' ? 'BEFORE' : 'AFTER'} />
        )}

        {/* User Profile Menu */}
        <div className="relative" ref={userMenuRef}>
          <button
            onClick={() => setShowUserMenu(!showUserMenu)}
            className="flex items-center gap-2 cursor-pointer focus:outline-none"
            aria-label="User profile"
            aria-expanded={showUserMenu}
          >
            <div
              className="pw-profile-initials"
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

              {guide && (
                <button type="button" className="w-full text-left px-4 py-2 text-xs font-medium hover:bg-slate-50"
                  onClick={() => { setShowUserMenu(false); setReplay(value => value + 1); }}>
                  {guideText(i18n.language, 'Replay tips', 'வழிகாட்டியை மீண்டும் காட்டு', 'ඉඟි නැවත බලන්න')}
                </button>
              )}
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
    {guide && user && <QuickGuide key={user.id + ':' + path + ':' + replay} page={guide} replay={replay > 0} />}
    </>
  );
};
