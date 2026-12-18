'use client';

import { Check } from 'lucide-react';
import { useAuthNavigation } from '@/hooks/useAuthNavigation';
import { useTranslation } from 'react-i18next';

export function JourneySection() {
  const { navigateWithAuth } = useAuthNavigation();
  const { t } = useTranslation();

  return (
    <section id="journey" className="w-full max-w-5xl mx-auto px-6 py-24 flex flex-col items-center">
      <div className="text-center mb-16">
        <p className="text-deep-blue font-semibold tracking-widest uppercase text-sm mb-4 font-mono">{t('landing.twoJourneys', 'Two Journeys')}</p>
        <h2 className="text-4xl md:text-5xl font-extrabold text-text-main max-w-2xl mx-auto leading-tight font-heading">
          {t('landing.journeyHeadline', 'Wherever you are, PathWise meets you there')}
        </h2>
      </div>

      <div className="w-full flex flex-col gap-12">
        {/* Card 1: Before A/L */}
        <div className="w-full bg-white border border-gray-100 rounded-[2rem] p-8 md:p-12 shadow-sm flex flex-col lg:flex-row gap-12 items-center">
          <div className="flex-1 flex flex-col items-start text-left">
            <span className="inline-block px-3 py-1 bg-teal/10 text-teal font-bold text-xs rounded-md mb-6 uppercase tracking-wider font-mono">{t('landing.beforeAlBtn', 'Before A/L')}</span>
            <h3 className="text-3xl font-extrabold text-text-main mb-6 leading-tight font-heading">
              {t('landing.beforeAlHeadline', '"I don\'t know which A/L subjects to choose."')}
            </h3>
            <div className="border-l-2 border-teal/40 pl-4 mb-8">
              <p className="text-secondary italic leading-relaxed text-lg">
                {t('landing.beforeAlSub', 'Explore A/L streams, discover allowed 3-subject combinations, and see the exact university degree pathways they unlock — with zero guesswork or pressure.')}
              </p>
            </div>
            <ul className="space-y-4 mb-10 w-full">
              <li className="flex items-center gap-3 text-text-main font-medium">
                <div className="bg-teal/20 p-1 rounded-full"><Check size={14} className="text-teal stroke-[3]" /></div> 
                3 flexible entry modes (Career Goal, Subject Interests, or Discover)
              </li>
              <li className="flex items-center gap-3 text-text-main font-medium">
                <div className="bg-teal/20 p-1 rounded-full"><Check size={14} className="text-teal stroke-[3]" /></div> 
                Official UGC subject combination rule validation
              </li>
              <li className="flex items-center gap-3 text-text-main font-medium">
                <div className="bg-teal/20 p-1 rounded-full"><Check size={14} className="text-teal stroke-[3]" /></div> 
                Connected degree pathways & university explorer
              </li>
            </ul>
            <button
              type="button"
              onClick={() => navigateWithAuth('/before-al')}
              className="px-6 py-3 bg-[#0D645B] hover:bg-[#0A4E46] text-white font-semibold rounded-xl shadow-md shadow-[#0D645B]/20 hover:shadow-lg transition-all active:scale-95 cursor-pointer"
            >
              {t('landing.step1Title', 'Start exploring subjects')}
            </button>
          </div>
          <div className="flex-1 w-full">
            {/* Right side mock graphic representing actual Before A/L pathway matching */}
            <div className="bg-gradient-to-br from-slate-50 to-teal-50/40 border border-slate-200/90 rounded-2xl p-6 shadow-xs w-full max-w-md mx-auto space-y-4">
              <div className="pb-3 border-b border-slate-200/80">
                <span className="text-[10px] font-bold text-teal uppercase tracking-wider font-mono">Pathway Match</span>
                <h4 className="text-sm font-bold text-slate-900 font-heading">Physical Science (Maths)</h4>
              </div>

              <div className="space-y-1.5">
                <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wide">Selected 3 Subjects:</span>
                <div className="flex flex-wrap gap-1.5">
                  <span className="px-2.5 py-1 bg-white border border-teal-200/80 text-teal font-bold text-xs rounded-lg shadow-2xs">
                    Combined Mathematics
                  </span>
                  <span className="px-2.5 py-1 bg-white border border-teal-200/80 text-teal font-bold text-xs rounded-lg shadow-2xs">
                    Physics
                  </span>
                  <span className="px-2.5 py-1 bg-white border border-teal-200/80 text-teal font-bold text-xs rounded-lg shadow-2xs">
                    Chemistry
                  </span>
                </div>
              </div>

              <div className="pt-2 border-t border-slate-200/80 space-y-2">
                <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wide">Available Degree Pathways:</span>
                <div className="space-y-1.5">
                  <div className="p-2.5 rounded-xl bg-white border border-slate-200/70 shadow-2xs text-xs font-bold text-slate-800">
                    BSc Eng (Hons) in Engineering
                  </div>
                  <div className="p-2.5 rounded-xl bg-white border border-slate-200/70 shadow-2xs text-xs font-bold text-slate-800">
                    BSc (Hons) in Computer Science
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Card 2: After A/L */}
        <div className="w-full bg-white border border-gray-100 rounded-[2rem] p-8 md:p-12 shadow-sm flex flex-col lg:flex-row gap-12 items-center">
          <div className="flex-1 flex flex-col items-start text-left">
            <span className="inline-block px-3 py-1 bg-blue-50 text-deep-blue font-bold text-xs rounded-md mb-6 uppercase tracking-wider font-mono">{t('landing.afterAlBtn', 'After A/L')}</span>
            <h3 className="text-3xl font-extrabold text-text-main mb-6 leading-tight font-heading">
              {t('landing.afterAlHeadline', '"I got my results. What can I apply for?"')}
            </h3>
            <div className="border-l-2 border-deep-blue/40 pl-4 mb-8">
              <p className="text-secondary italic leading-relaxed text-lg">
                {t('landing.afterAlSub', 'Enter your results and Z-score, and PathWise checks them against published UGC requirements — clearly, with a reason and a source for every result.')}
              </p>
            </div>
            <ul className="space-y-4 mb-10 w-full">
              <li className="flex items-center gap-3 text-text-main font-medium">
                <div className="bg-blue-100 p-1 rounded-full"><Check size={14} className="text-deep-blue stroke-[3]" /></div> 
                Automated eligibility checking
              </li>
              <li className="flex items-center gap-3 text-text-main font-medium">
                <div className="bg-blue-100 p-1 rounded-full"><Check size={14} className="text-deep-blue stroke-[3]" /></div> 
                University & degree explorer
              </li>
              <li className="flex items-center gap-3 text-text-main font-medium">
                <div className="bg-blue-100 p-1 rounded-full"><Check size={14} className="text-deep-blue stroke-[3]" /></div> 
                Compare up to 4 courses side by side
              </li>
            </ul>
            <button
              type="button"
              onClick={() => navigateWithAuth('/after-al/results')}
              className="px-6 py-3 bg-deep-blue hover:bg-[#153860] text-white font-semibold rounded-xl shadow-md shadow-deep-blue/20 transition-all active:scale-95 cursor-pointer"
            >
              {t('landing.checkEligibilityBtn', 'Check my eligibility')}
            </button>
          </div>
          <div className="flex-1 w-full">
            {/* Right side mock graphic matching Card 1 structure */}
            <div className="bg-gradient-to-br from-slate-50 to-blue-50/40 border border-slate-200/90 rounded-2xl p-6 shadow-xs w-full max-w-md mx-auto space-y-4">
              <div className="pb-3 border-b border-slate-200/80">
                <span className="text-[10px] font-bold text-deep-blue uppercase tracking-wider font-mono">Eligibility Evaluation</span>
                <h4 className="text-sm font-bold text-slate-900 font-heading">Physical Science (Colombo District)</h4>
              </div>

              <div className="space-y-1.5">
                <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wide">Submitted Results & Z-Score:</span>
                <div className="flex flex-wrap gap-1.5">
                  <span className="px-2.5 py-1 bg-white border border-blue-200/80 text-deep-blue font-bold text-xs rounded-lg shadow-2xs">
                    Comb. Maths: A
                  </span>
                  <span className="px-2.5 py-1 bg-white border border-blue-200/80 text-deep-blue font-bold text-xs rounded-lg shadow-2xs">
                    Physics: B
                  </span>
                  <span className="px-2.5 py-1 bg-white border border-blue-200/80 text-deep-blue font-bold text-xs rounded-lg shadow-2xs">
                    Chemistry: B
                  </span>
                  <span className="px-2.5 py-1 bg-white border border-blue-200/80 text-deep-blue font-bold text-xs rounded-lg shadow-2xs">
                    Z-Score: 1.8420
                  </span>
                </div>
              </div>

              <div className="pt-2 border-t border-slate-200/80 space-y-2">
                <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wide">Evaluated Degree Programs:</span>
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between p-2.5 rounded-xl bg-white border border-slate-200/70 shadow-2xs text-xs">
                    <span className="font-bold text-slate-800">Computer Science, UOC</span>
                    <span className="text-[10px] font-bold text-teal bg-teal/10 px-2 py-0.5 rounded-md border border-teal-200/60">Eligible</span>
                  </div>
                  <div className="flex items-center justify-between p-2.5 rounded-xl bg-white border border-slate-200/70 shadow-2xs text-xs">
                    <span className="font-bold text-slate-800">Data Science, UOM</span>
                    <span className="text-[10px] font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-md border border-amber-200/60">Needs Review</span>
                  </div>
                  <div className="flex items-center justify-between p-2.5 rounded-xl bg-white border border-slate-200/70 shadow-2xs text-xs">
                    <span className="font-bold text-slate-800">Electronic & Telecom Eng, UOM</span>
                    <span className="text-[10px] font-bold text-red-700 bg-red-50 px-2 py-0.5 rounded-md border border-red-200/60">Not Eligible</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
