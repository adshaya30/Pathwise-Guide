'use client';

import { useEffect, useRef, useState } from 'react';
import { Menu, X } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { Link } from '@/lib/routerCompat';
import { LanguageSelector } from '@/components/common/LanguageSelector';
import { useTranslation } from 'react-i18next';

function scrollBehavior(): ScrollBehavior {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth';
}

export function Header() {
  const { isLoading } = useAuth();
  const { t, i18n } = useTranslation();
  const [open, setOpen] = useState(false);
  const menu = useRef<HTMLDivElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const menuLabel = i18n.language.startsWith('ta') ? 'பட்டி' : i18n.language.startsWith('si') ? 'මෙනුව' : 'Menu';

  useEffect(() => {
    if (!open) return;
    const desktop = window.matchMedia('(min-width: 1024px)');
    const close = () => setOpen(false);
    const outside = (event: Event) => {
      if (!menu.current?.contains(event.target as Node)) close();
    };
    document.addEventListener('pointerdown', outside);
    document.addEventListener('focusin', outside);
    desktop.addEventListener('change', close);
    return () => {
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('focusin', outside);
      desktop.removeEventListener('change', close);
    };
  }, [open]);

  const sections = (
    <>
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
    </>
  );
  const account = (
    <>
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
    </>
  );
  return (
    <header className="w-full border-b border-gray-200 bg-bg-main/80 backdrop-blur-md sticky top-0 z-50">
      <div className="pw-container min-h-16 py-2 flex items-center justify-between">
        <Link to="/" aria-busy={isLoading} className="pw-brand font-bold text-text-main font-heading">
          PathWise
        </Link>
        <nav className="hidden lg:flex items-center gap-6">{sections}</nav>
        <div className="flex items-center gap-1 lg:gap-3">
          <LanguageSelector variant="globe" />
          <div className="hidden lg:flex items-center gap-3">{account}</div>
          <div ref={menu} className="lg:hidden" onKeyDown={event => {
            if (event.key === 'Escape' && open) {
              setOpen(false);
              toggle.current?.focus();
            }
          }}>
            <button ref={toggle} type="button" className="pw-menu-toggle"
              aria-label={menuLabel} aria-expanded={open} aria-controls="landing-menu"
              onClick={() => setOpen(value => !value)}>
              {open ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
            </button>
            <nav id="landing-menu" hidden={!open} aria-label={menuLabel}
              onClick={event => {
                if ((event.target as Element).closest('a')) setOpen(false);
              }}>
              <div>{account}</div>
              {sections}
            </nav>
          </div>
        </div>
      </div>
    </header>
  );
}
