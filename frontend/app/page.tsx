'use client';

import { useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { LandingMotion } from '@/components/landing/LandingMotion';
import { LandingFooter } from '@/components/landing/LandingFooter';
import { Header } from '@/components/landing/Header';
import { HowItWorksSection } from '@/components/landing/HowItWorksSection';
import { JourneySection } from '@/components/landing/JourneySection';
import { AISection } from '@/components/landing/AISection';
import { UgcCutoffExplorerSection } from '@/components/landing/UgcCutoffExplorerSection';
import { FloatingChatWidget } from '@/components/chat/FloatingChatWidget';
import { useAuthNavigation } from '@/hooks/useAuthNavigation';
import { useTranslation } from 'react-i18next';

export default function LandingPage() {
  const { isAuthenticated } = useAuth();
  const [advisorOpen, setAdvisorOpen] = useState(false);
  const { navigateWithAuth } = useAuthNavigation();
  const { t } = useTranslation();

  return (
    <div id="top" className="pw-home min-h-screen relative flex flex-col font-sans">
      <Header />
      <main className="flex-1 w-full mx-auto">
        <section className="pw-hero">
          <div className="pw-hero-copy">
            <h1 className="text-3xl sm:text-5xl md:text-6xl font-extrabold tracking-tight mb-6 font-heading">
              <span className="block text-deep-blue">{t('landing.heroTitle')}</span>
            </h1>

            <p className="text-base sm:text-lg md:text-xl text-secondary leading-relaxed mb-10 max-w-3xl">
              {t('landing.heroSubtitle')}
            </p>

            <div className="pw-paths flex flex-wrap justify-center items-center gap-3 sm:gap-4">
              <button
                type="button"
                onClick={() => navigateWithAuth('/before-al')}
                className="px-6 py-3.5 bg-[#0D645B] hover:bg-[#0A4E46] text-white font-semibold rounded-xl transition-all shadow-sm hover:shadow-md text-base md:text-lg active:scale-95 cursor-pointer"
              >
                {t('landing.beforeAlBtn', 'Before A/L')}
              </button>
              <button
                type="button"
                onClick={() => navigateWithAuth('/after-al/results')}
                className="px-6 py-3.5 bg-deep-blue hover:bg-[#153860] text-white font-semibold rounded-xl transition-all shadow-sm hover:shadow-md text-base md:text-lg active:scale-95 cursor-pointer"
              >
                {t('landing.afterAlBtn', 'After A/L')}
              </button>
            </div>
          </div>
          <LandingMotion />
        </section>

        {/* How It Works Section */}
        <HowItWorksSection />

        {/* UGC Cut-Off Marks Explorer Section */}
        <div className="pw-container">
          <UgcCutoffExplorerSection />

          {/* Two Journeys Section */}
          <JourneySection />

          {/* AI Section */}
          <AISection onTry={() => isAuthenticated ? navigateWithAuth('/after-al/ai') : setAdvisorOpen(true)} />
        </div>
      </main>
      <LandingFooter />

      {/* Floating PathWise AI Advisor */}
      <FloatingChatWidget themeColor="teal" open={advisorOpen} onOpenChange={setAdvisorOpen} />
    </div>
  );
}
