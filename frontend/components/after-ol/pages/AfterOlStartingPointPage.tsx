'use client';

import { useTranslation } from 'react-i18next';
import type { FC } from 'react';
import { useNavigate, Link } from '@/lib/routerCompat';
import { ArrowRight, ArrowLeft } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { FloatingChatWidget } from '@/components/chat/FloatingChatWidget';

export const AfterOlStartingPointPage: FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();

  const options = [
    {
      id: 'destination',
      badge: 'I HAVE A DESTINATION',
      title: 'I know what I want to become',
      actionText: 'Explore my goal',
      path: '/before-al/career',
    },
    {
      id: 'interests',
      badge: 'I KNOW WHAT ENERGISES ME',
      title: 'I know what I like',
      actionText: 'Explore my interests',
      path: '/before-al/interest',
    },
    {
      id: 'discover',
      badge: 'I WANT ROOM TO DISCOVER',
      title: "I'm not sure yet",
      actionText: 'Help me discover',
      path: '/before-al/discover',
    },
  ];

  return (
    <div className="pw-before min-h-screen text-slate-800 flex flex-col selection:bg-[#fff0c7] selection:text-(--ink) font-sans">
      {/* Top Header */}
      <header className="w-full border-b border-slate-200/80 bg-white/90 backdrop-blur-md sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link to="/" className="text-xl font-bold text-slate-900 font-heading tracking-tight flex items-center gap-2">
              <img
                src="/roo/roo.webp"
                alt="PathWise"
                className="pw-roo w-8 h-8 object-contain"
              />
              <span>PathWise</span>
            </Link>
            <span className="px-2.5 py-0.5 rounded-full bg-[#fff0c7] text-(--pine) border border-(--gold)/70 font-sans text-xs font-bold">
              {t('nav.afterOlPortal')}
            </span>
          </div>

          <div className="flex w-full sm:w-auto items-center justify-between gap-3">
            <Link
              to="/after-al/results"
              className="inline-flex min-h-11 min-w-0 items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-(--pine) transition-colors px-3 py-1.5 rounded-xl hover:bg-slate-100/70"
            >
              <span>{t('nav.switchToAfterAl')}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>

            {isAuthenticated ? (
              <div className="flex shrink-0 items-center gap-2.5 pl-2 border-l border-slate-200">
                <div className="w-8 h-8 rounded-full bg-(--pine) text-white font-semibold text-xs flex items-center justify-center shadow-2xs">
                  {user?.fullName?.charAt(0) || 'U'}
                </div>
                <span className="text-xs font-semibold text-slate-700 hidden md:inline truncate max-w-[120px]">
                  {user?.fullName || 'Student'}
                </span>
              </div>
            ) : (
              <Link
                to="/login"
                className="px-4 py-1.5 text-xs font-bold text-slate-700 hover:text-slate-900 bg-[#fffbf0] border border-slate-200 rounded-xl hover:bg-slate-50 shadow-2xs transition-all"
              >
                Sign in
              </Link>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-6 py-12 md:py-20 flex flex-col justify-center">
        {/* Section Header */}
        <div className="mb-10 md:mb-14">
          <div className="text-[12px] font-bold text-(--pine) uppercase tracking-[0.14em] mb-3">
            YOUR STARTING POINT
          </div>
          <h1 className="text-3xl sm:text-4xl md:text-[44px] font-extrabold text-(--ink) tracking-tight leading-tight font-heading">
            What do you already know?
          </h1>
        </div>

        {/* 3 Pathway Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-7 items-stretch">
          {options.map((option) => {
            return (
              <button
                type="button"
                key={option.id}
                onClick={() => {
                  const mode = option.id === 'destination' ? 'goal' : option.id;
                  if (typeof window !== 'undefined') {
                    localStorage.setItem('pathwise_ol_starting_point', mode);
                  }
                  navigate(option.path);
                }}
                className="pw-choice"
              >
                <img src={`/roo/${option.id}.webp`} width={450} height={230} alt="" />
                <span className="pw-eyebrow">{option.badge}</span>
                <span className="pw-choice-title pb-4">{option.title}</span>
                <span className="pw-action">{option.actionText} <span aria-hidden="true">→</span></span>
              </button>

            );
          })}
        </div>

        {/* Bottom Helper Bar */}
        <div className="mt-14 pt-8 border-t border-slate-200/80 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <p>
            Not sure which to choose? All pathways let you explore subject combinations and future university requirements.
          </p>
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 font-semibold text-slate-600 hover:text-slate-900 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Home</span>
          </Link>
        </div>
      </main>

      {/* Floating PathWise AI Advisor */}
      <FloatingChatWidget themeColor="teal" />
    </div>
  );
};
