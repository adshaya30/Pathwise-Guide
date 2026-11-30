'use client';

import type { FC } from 'react';
import { Sparkles, Check, ArrowRight } from 'lucide-react';
import { useAuthNavigation } from '@/hooks/useAuthNavigation';
import { useTranslation } from 'react-i18next';

export const AISection: FC = () => {
  const { navigateWithAuth } = useAuthNavigation();
  const { t } = useTranslation();

  return (
    <section id="ai-assistant" className="w-full max-w-5xl mx-auto px-6 py-12 mb-20">
      {/* Section Header */}
      <div className="text-center max-w-3xl mx-auto mb-10 md:mb-12">
        <h2 className="text-4xl md:text-5xl font-extrabold text-slate-900 tracking-tight leading-tight mb-4 font-heading">
          {t('landing.aiTitle', 'PathWise AI Assistant')}
        </h2>
        <p className="text-lg md:text-xl text-slate-600 leading-relaxed font-normal">
          {t('landing.aiSubtitle', 'Ask questions in plain language and get instant explanations verified by official UGC rules.')}
        </p>
      </div>

      <div className="w-full bg-white border border-gray-100 rounded-[2rem] p-8 md:p-12 shadow-sm flex flex-col lg:flex-row gap-12 items-center">
        {/* Left Side: Content */}
        <div className="flex-1 flex flex-col items-start text-left">
          <span className="inline-block px-3 py-1 bg-blue-50 text-deep-blue font-bold text-xs rounded-md mb-6 uppercase tracking-wider font-mono border border-blue-200/60">
            PathWise AI
          </span>
          <h3 className="text-3xl md:text-4xl font-extrabold text-text-main mb-6 leading-tight font-heading">
            {t('landing.aiTagline', "An assistant that explains — it doesn't decide")}
          </h3>
          <div className="border-l-2 border-deep-blue/40 pl-4 mb-8">
            <p className="text-secondary italic leading-relaxed text-lg">
              {t('landing.aiExplanation', 'Eligibility is always calculated by our rules engine using structured UGC data. PathWise AI explains the result in plain language and always shows its verified source.')}
            </p>
          </div>
          <ul className="space-y-4 mb-10 w-full">
            <li className="flex items-center gap-3 text-text-main font-medium">
              <div className="bg-blue-100/80 p-1 rounded-full"><Check size={14} className="text-deep-blue stroke-[3]" /></div>
              No hallucinated rules — grounded in verified official handbooks
            </li>
            <li className="flex items-center gap-3 text-text-main font-medium">
              <div className="bg-blue-100/80 p-1 rounded-full"><Check size={14} className="text-deep-blue stroke-[3]" /></div>
              Page-level citations for every requirement and cutoff
            </li>
            <li className="flex items-center gap-3 text-text-main font-medium">
              <div className="bg-blue-100/80 p-1 rounded-full"><Check size={14} className="text-deep-blue stroke-[3]" /></div>
              Multi-lingual explanations in Sinhala, Tamil, and English
            </li>
          </ul>
          <button
            type="button"
            onClick={() => navigateWithAuth('/after-al/ai')}
            className="px-6 py-3 bg-deep-blue hover:bg-[#153860] text-white font-semibold rounded-xl shadow-md shadow-deep-blue/20 transition-all active:scale-95 cursor-pointer flex items-center gap-2"
          >
            <Sparkles className="w-4 h-4" />
            <span>{t('landing.tryAiBtn', 'Try PathWise AI')}</span>
          </button>
        </div>

        {/* Right Side: Mock Chat UI matching Card 1 & 2 */}
        <div className="flex-1 w-full">
          <div className="bg-gradient-to-br from-slate-50 to-blue-50/40 border border-slate-200/90 rounded-2xl p-6 shadow-xs w-full max-w-md mx-auto space-y-4">
            {/* Chat Header */}
            <div className="flex items-center justify-between pb-3 border-b border-slate-200/80">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-[#E8EEF5] border border-[#D0DDEB] text-[#1b497d] flex items-center justify-center shadow-2xs flex-shrink-0">
                  <Sparkles className="w-4.5 h-4.5 text-[#1b497d] fill-[#1b497d]" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-slate-900 font-heading">PathWise Assistant</h4>
                  <div className="flex items-center gap-1.5 text-[11px] text-emerald-600 font-medium">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                    <span>Official UGC Knowledge Base</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Chat Body */}
            <div className="space-y-3">
              {/* User Message */}
              <div className="flex justify-end">
                <div className="bg-deep-blue text-white rounded-2xl rounded-tr-xs px-4 py-2.5 max-w-[85%] text-xs md:text-sm font-medium shadow-xs">
                  Why am I not eligible for Software Engineering?
                </div>
              </div>

              {/* Assistant Message */}
              <div className="flex justify-start">
                <div className="bg-white border border-slate-200/80 rounded-2xl rounded-tl-xs p-3.5 max-w-[95%] shadow-2xs space-y-2 text-xs md:text-sm text-slate-800 leading-relaxed">
                  <p>
                    Your Combined Maths grade (<strong className="text-deep-blue font-semibold">C</strong>) is below the published minimum (<strong className="text-slate-900 font-semibold">B</strong>) for this degree program in 2026/27. Your other subjects meet the criteria.
                  </p>
                  <div className="pt-2 border-t border-slate-100 flex items-center gap-1.5 text-[11px] text-slate-500 font-mono">
                    <span className="font-bold text-slate-700">Source:</span>
                    <span>UGC Admissions Handbook 2026/27, p. 62</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Mock Input Bar */}
            <div className="pt-2 border-t border-slate-200/80 flex items-center gap-2">
              <input
                type="text"
                disabled
                placeholder="Ask about admissions, minimum cutoffs..."
                className="w-full px-3 py-2 text-xs bg-white border border-slate-200/80 rounded-xl text-slate-400 cursor-not-allowed select-none"
              />
              <button
                type="button"
                onClick={() => navigateWithAuth('/after-al/ai')}
                className="p-2 bg-deep-blue text-white rounded-xl shadow-xs hover:bg-[#153860] transition-colors cursor-pointer shrink-0"
              >
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
