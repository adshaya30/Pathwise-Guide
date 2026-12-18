'use client';

import { BookOpen, ClipboardCheck, Compass, SlidersHorizontal } from 'lucide-react';
import type { FC } from 'react';
import { useAuthNavigation } from '@/hooks/useAuthNavigation';
import { useTranslation } from 'react-i18next';

export const HowItWorksSection: FC = () => {
  const { navigateWithAuth } = useAuthNavigation();
  const { t } = useTranslation();

  const steps = [
    {
      Icon: Compass,
      title: t('landing.step1Title'),
      description: t('landing.step1Desc'),
      targetPath: '/before-al',
    },
    {
      Icon: BookOpen,
      title: t('landing.step2Title'),
      description: t('landing.step2Desc'),
      targetPath: '/before-al',
    },
    {
      Icon: ClipboardCheck,
      title: t('landing.step3Title'),
      description: t('landing.step3Desc'),
      targetPath: '/after-al/results',
    },
    {
      Icon: SlidersHorizontal,
      title: t('landing.step4Title'),
      description: t('landing.step4Desc'),
      targetPath: '/after-al/results',
    },
  ];

  return (
    <section id="how-it-works" className="w-full mx-auto">
      <h2 className="pw-title">{t('landing.howItWorksTitle')}</h2>
      <div className="pw-steps">
        {steps.map(({ Icon, title, description, targetPath }) => (
          <button key={title} type="button" onClick={() => navigateWithAuth(targetPath)}>
            <Icon className="pw-step-art" aria-hidden="true" strokeWidth={1.6} />
            <span>
              <span className="pw-step-title">{title}</span>
              <span>{description}</span>
            </span>
          </button>
        ))}
      </div>
    </section>
  );
};
