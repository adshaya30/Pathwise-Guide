'use client';

import type { FC } from 'react';
import { Compass, BookOpen, CheckCircle2, SlidersHorizontal } from 'lucide-react';
import { useAuthNavigation } from '@/hooks/useAuthNavigation';
import { useTranslation } from 'react-i18next';

export const HowItWorksSection: FC = () => {
  const { navigateWithAuth } = useAuthNavigation();
  const { t } = useTranslation();

  const steps = [
    {
      stepNumber: '01',
      icon: Compass,
      iconBg: 'bg-teal/10 text-teal',
      title: t('landing.step1Title', 'Choose Stream & 3 Subjects'),
      description: t('landing.step1Desc', 'Explore allowed A/L subjects by career goals or personal interests. PathWise automatically verifies combinations against official UGC rules.'),
      targetPath: '/before-al',
    },
    {
      stepNumber: '02',
      icon: BookOpen,
      iconBg: 'bg-blue-50 text-deep-blue',
      title: t('landing.step2Title', 'Map Future Degree Pathways'),
      description: t('landing.step2Desc', 'Discover which state university degrees your subject stream unlocks — complete with special prerequisites and career avenues.'),
      targetPath: '/before-al',
    },
    {
      stepNumber: '03',
      icon: CheckCircle2,
      iconBg: 'bg-indigo-50 text-indigo-700',
      title: t('landing.step3Title', 'Automated Eligibility Check'),
      description: t('landing.step3Desc', 'Enter your A/L grades, stream, and district Z-score. PathWise transparently evaluates minimum criteria with clear reasons and official citations.'),
      targetPath: '/after-al/results',
    },
    {
      stepNumber: '04',
      icon: SlidersHorizontal,
      iconBg: 'bg-amber-50 text-amber-700',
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
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 w-full">
        {steps.map((item, idx) => {
          const Icon = item.icon;
          return (
            <div
              key={idx}
              onClick={() => navigateWithAuth(item.targetPath)}
              className="bg-white rounded-2xl p-6 md:p-7 border border-slate-200/80 shadow-xs hover:shadow-xl hover:border-slate-300 hover:-translate-y-1 transition-all duration-200 flex flex-col justify-between group relative overflow-hidden cursor-pointer"
            >
              {/* Step Number Watermark */}
              <span className="absolute top-3 right-4 font-mono font-extrabold text-4xl text-slate-100 select-none group-hover:text-slate-200/80 transition-colors pointer-events-none">
                {item.stepNumber}
              </span>

              <div>
                {/* Icon Box */}
                <div className="mb-6">
                  <div className={`w-12 h-12 rounded-xl flex items-center justify-center shadow-2xs ${item.iconBg}`}>
                    <Icon className="w-6 h-6 stroke-[2.2]" />
                  </div>
                </div>

                <h3 className="text-lg font-bold text-slate-900 mb-2.5 leading-snug group-hover:text-deep-blue transition-colors font-heading">
                  {item.title}
                </h3>

                <p className="text-xs md:text-sm text-slate-600 leading-relaxed font-normal">
                  {item.description}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};
