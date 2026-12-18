'use client';

import { Header } from '@/components/landing/Header';
import { PwaInstallButton } from '@/components/common/PwaInstall';
import { HowItWorksSection } from '@/components/landing/HowItWorksSection';
import { JourneySection } from '@/components/landing/JourneySection';
import { AISection } from '@/components/landing/AISection';
import { UgcCutoffExplorerSection } from '@/components/landing/UgcCutoffExplorerSection';
import { FloatingChatWidget } from '@/components/chat/FloatingChatWidget';
import { useAuthNavigation } from '@/hooks/useAuthNavigation';
import { useTranslation } from 'react-i18next';

export default function LandingPage() {
  const { navigateWithAuth } = useAuthNavigation();
  const { t } = useTranslation();

  return (
    <div className="min-h-screen bg-bg-main relative overflow-hidden flex flex-col font-sans">
      <Header />
      {/* Decorative Background Elements */}
      <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none z-0">
        <div className="absolute -top-40 -left-40 w-96 h-96 bg-deep-blue/10 rounded-full blur-3xl"></div>
        <div className="absolute top-40 right-20 w-80 h-80 bg-teal/10 rounded-full blur-3xl"></div>
        <div className="absolute -bottom-20 left-1/3 w-[30rem] h-[30rem] bg-amber/10 rounded-full blur-3xl"></div>
      </div>
      
      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 flex flex-col relative z-10 py-10 sm:py-16 md:py-24">
        
        {/* Hero Section */}
        <section className="text-center w-full max-w-4xl mx-auto flex flex-col items-center mb-8 md:mb-12">
          <h1 className="text-3xl sm:text-5xl md:text-6xl font-extrabold tracking-tight mb-6 font-heading">
            <span className="block text-deep-blue">{t('landing.heroTitle')}</span>
          </h1>
          
          <p className="text-base sm:text-lg md:text-xl text-secondary leading-relaxed mb-10 max-w-3xl">
            {t('landing.heroSubtitle')}
          </p>

          <div className="flex flex-wrap justify-center items-center gap-3 sm:gap-4 mb-6">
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
          
          <PwaInstallButton />

          <p className="text-sm text-secondary/80 font-medium">
            {t('landing.trustedByStudents')}
          </p>
        </section>

        {/* How It Works Section */}
        <HowItWorksSection />

        {/* UGC Cut-Off Marks Explorer Section */}
        <UgcCutoffExplorerSection />

        {/* Two Journeys Section */}
        <JourneySection />

        {/* AI Section */}
        <AISection />
      </main>

      {/* Floating PathWise AI Advisor */}
      <FloatingChatWidget themeColor="teal" />
    </div>
  );
}
