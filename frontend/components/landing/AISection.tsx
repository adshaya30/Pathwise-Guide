'use client';

import type { FC } from 'react';
import { ArrowRight } from 'lucide-react';
import { useAuthNavigation } from '@/hooks/useAuthNavigation';
import { useTranslation } from 'react-i18next';

export const AISection: FC = () => {
  const { navigateWithAuth } = useAuthNavigation();
  const { t } = useTranslation();

  return (
    <section id="ai-assistant" className="pw-reader">
      <div className="pw-reader-copy">
        <h2>{t('landing.aiTitle')}</h2>
        <p>{t('landing.aiLanguages')}</p>
        <button type="button" onClick={() => navigateWithAuth('/after-al/ai')}>
          {t('landing.tryAiBtn')} <ArrowRight aria-hidden="true" />
        </button>
      </div>
      <svg className="pw-reader-art" viewBox="0 0 427 276" preserveAspectRatio="xMaxYMax meet" aria-hidden="true" focusable="false">
        <image href="/roo/reader.webp" width="427" height="276" />
        {[44, 63, 82].map(x => <circle key={x} cx={x} cy="78.5" r="5.5" fill="var(--gold)" />)}
      </svg>
    </section>
  );
};
