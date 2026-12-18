'use client';

import { ArrowUp, ArrowUpRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAuthNavigation } from '@/hooks/useAuthNavigation';

export function LandingFooter() {
  const { t } = useTranslation();
  const { navigateWithAuth } = useAuthNavigation();

  return (
    <footer className="pw-footer">
      <div className="pw-container">
        <div className="pw-footer-links">
          <div>
            <a href="#top" className="pw-brand">PathWise</a>
            <p>{t('landing.heroTitle')}</p>
            <small>© 2026 PathWise</small>
          </div>
          <div>
            <h2>{t('nav.yourJourney')}</h2>
            <button type="button" onClick={() => navigateWithAuth('/before-al')}>{t('landing.beforeAlBtn')} <ArrowUpRight size={15} aria-hidden="true" /></button>
            <button type="button" onClick={() => navigateWithAuth('/after-al/results')}>{t('landing.afterAlBtn')} <ArrowUpRight size={15} aria-hidden="true" /></button>
          </div>
          <div>
            <h2>{t('landing.footerExplore')}</h2>
            <a href="#how-it-works">{t('nav.howItWorks')}</a>
            <a href="#cutoff-explorer">{t('nav.ugcCutoffExplorer')}</a>
            <a href="#ai-assistant">{t('nav.pathwiseAi')}</a>
          </div>
          <div className="pw-footer-base">
            <a href="#top"><ArrowUp size={17} aria-hidden="true" />{t('landing.backToTop')}</a>
          </div>
        </div>
      </div>
    </footer>
  );
}
