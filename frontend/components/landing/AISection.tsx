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
      <h2>{t('landing.aiTitle')}</h2>
      <p>{t('landing.aiLanguages')}</p>
      <button type="button" onClick={() => navigateWithAuth('/after-al/ai')}>
        {t('landing.tryAiBtn')} <ArrowRight aria-hidden="true" />
      </button>
    </section>
  );
};
