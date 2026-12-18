'use client';

import { ArrowRight } from 'lucide-react';
import { useAuthNavigation } from '@/hooks/useAuthNavigation';
import { useTranslation } from 'react-i18next';

export function JourneySection() {
  const { navigateWithAuth } = useAuthNavigation();
  const { t } = useTranslation();
  const journeys = [
    {
      route: '/before-al',
      label: t('landing.beforeAlBtn'),
      question: t('landing.subjectQuestion'),
      action: t('landing.exploreSubjects'),
    },
    {
      route: '/after-al/results',
      label: t('landing.afterAlBtn'),
      question: t('landing.courseQuestion'),
      action: t('landing.checkEligibilityBtn'),
    },
  ];

  return (
    <section id="journey" className="pw-block">
      <h2 className="pw-title">{t('landing.twoJourneys')}</h2>
      <div className="pw-journeys">
        {journeys.map(({ route, label, question, action }) => (
          <article className="pw-card" key={route}>
            <div className="pw-landscape"><span>{label}</span></div>
            <h3>{question}</h3>
            <button type="button" onClick={() => navigateWithAuth(route)}>
              {action} <ArrowRight aria-hidden="true" />
            </button>
          </article>
        ))}
      </div>
    </section>
  );
}
