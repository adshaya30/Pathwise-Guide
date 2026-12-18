'use client';

import type { FC } from 'react';
import { useAuthNavigation } from '@/hooks/useAuthNavigation';
import { useTranslation } from 'react-i18next';

export const HowItWorksSection: FC = () => {
  const { navigateWithAuth } = useAuthNavigation();
  const { t } = useTranslation();

  const steps = [
    {
      stepNumber: '01',
      title: t('landing.step1Title', 'Choose Stream & 3 Subjects'),
      description: t('landing.step1Desc', 'Explore allowed A/L subjects by career goals or personal interests. PathWise automatically verifies combinations against official UGC rules.'),
      targetPath: '/before-al',
    },
    {
      stepNumber: '02',
      title: t('landing.step2Title', 'Map Future Degree Pathways'),
      description: t('landing.step2Desc', 'Discover which state university degrees your subject stream unlocks — complete with special prerequisites and career avenues.'),
      targetPath: '/before-al',
    },
    {
      stepNumber: '03',
      title: t('landing.step3Title', 'Automated Eligibility Check'),
      description: t('landing.step3Desc', 'Enter your A/L grades, stream, and district Z-score. PathWise transparently evaluates minimum criteria with clear reasons and official citations.'),
      targetPath: '/after-al/results',
    },
    {
      stepNumber: '04',
      title: t('landing.step4Title', 'Compare & Decide with Confidence'),
      description: t('landing.step4Desc', 'Compare up to 4 university courses side by side across cut-offs, faculty locations, and intake capacities to build your official UGC application list.'),
      targetPath: '/after-al/results',
    },
  ];

  return (
    <section id="how-it-works" className="w-full max-w-6xl mx-auto px-6 py-6 md:py-10 flex flex-col items-center">
      {/* Section Title & Subtitle */}
      <div className="text-center max-w-3xl mx-auto mb-10 md:mb-12">
        <h2 className="text-4xl md:text-5xl font-extrabold text-slate-900 tracking-tight leading-tight mb-4 font-heading">
          {t('landing.howItWorksTitle', 'How PathWise Works for You')}
        </h2>
        <p className="text-lg md:text-xl text-slate-600 leading-relaxed font-normal">
          {t('landing.howItWorksSubtitle', 'From O/L subject selection to university admission — clear, verified guidance powered by official UGC rules and published cutoffs.')}
        </p>
      </div>

      {/* 4-Step Cards Grid */}
      <div className="pw-steps">
        {steps.map((item, idx) => (
          <button key={item.stepNumber} type="button" onClick={() => navigateWithAuth(item.targetPath)}>
            <span className="pw-step-art" aria-hidden="true"
              style={{ backgroundImage: `url(/roo/step${idx + 1}.webp)` }} />
            <span>
              <span className="pw-step-title">{item.stepNumber} {item.title}</span>
              <span>{item.description}</span>
            </span>
          </button>
        ))}
      </div>
    </section>
  );
};
