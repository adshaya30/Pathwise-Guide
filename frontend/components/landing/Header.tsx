'use client';

import { useAuth } from '@/context/AuthContext';
import { Link } from '@/lib/routerCompat';
import { LanguageSelector } from '@/components/common/LanguageSelector';
import { useTranslation } from 'react-i18next';

function scrollBehavior(): ScrollBehavior {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth';
}

export function Header() {
  const { isLoading } = useAuth();
  const { t } = useTranslation();
  return (
    <header className="w-full border-b border-gray-200 bg-bg-main/80 backdrop-blur-md sticky top-0 z-50">
      <div className="pw-container min-h-16 py-2 flex items-center justify-between">
        {/* Left: Brand */}
        <div className="flex items-center">
          <Link to="/" aria-busy={isLoading} className="pw-brand text-lg sm:text-xl font-bold text-text-main font-heading">
            PathWise
          </Link>
        </div>

        {/* Center: Navigation Links matching page order */}
        <nav className="hidden lg:flex items-center gap-6">
          <a
            href="#how-it-works"
            onClick={(e) => {
              e.preventDefault();
              const el = document.getElementById('how-it-works');
              if (el) {
                el.scrollIntoView({ behavior: scrollBehavior() });
              } else {
                window.location.href = '/#how-it-works';
              }
            }}
            className="text-sm font-medium text-secondary hover:text-text-main transition-colors"
          >
            {t('nav.howItWorks', 'How it works')}
          </a>
          <a 
            href="#cutoff-explorer"
            onClick={(e) => {
              e.preventDefault();
              const el = document.getElementById('cutoff-explorer');
              if (el) {
                el.scrollIntoView({ behavior: scrollBehavior() });
              } else {
                window.location.href = '/#cutoff-explorer';
              }
            }}
            className="text-sm font-medium text-secondary hover:text-text-main transition-colors"
          >
            {t('nav.ugcCutoffExplorer', 'UGC Cut-Off Marks Explorer')}
          </a>
          <a
            href="#journey"
            onClick={(e) => {
              e.preventDefault();
              const el = document.getElementById('journey');
              if (el) {
                el.scrollIntoView({ behavior: scrollBehavior() });
              } else {
                window.location.href = '/#journey';
              }
            }}
            className="text-sm font-medium text-secondary hover:text-text-main transition-colors"
          >
            {t('nav.yourJourney', 'Your journey')}
          </a>
          <a
            href="#ai-assistant"
            onClick={(e) => {
              e.preventDefault();
              const el = document.getElementById('ai-assistant');
              if (el) {
                el.scrollIntoView({ behavior: scrollBehavior() });
              } else {
                window.location.href = '/#ai-assistant';
              }
            }}
            className="text-sm font-medium text-secondary hover:text-text-main transition-colors"
          >
            {t('nav.pathwiseAi', 'PathWise AI')}
          </a>
        </nav>

        {/* Right: Actions (Language Selector, Log in, Get started) */}
        <div className="flex items-center gap-1 sm:gap-3">
          <LanguageSelector variant="globe" />
          <Link 
            to="/login"
            className="px-2 sm:px-4 py-2 text-xs sm:text-sm font-semibold text-text-main bg-white border border-gray-200 rounded-md hover:bg-gray-50 transition-colors shadow-sm"
          >
            {t('auth.signIn')}
          </Link>
          <Link 
            to="/register"
            className="px-2 sm:px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-deep-blue rounded-md hover:bg-[#153860] transition-colors shadow-sm"
          >
            {t('landing.getStarted')}
          </Link>
        </div>
      </div>
    </header>
  );
}
