'use client';

import React from 'react';
import Link from 'next/link';
import { LanguageSelector } from '@/components/common/LanguageSelector';

interface AdminHeaderProps {
  title?: string;
  description?: string;
  showStudentPortal?: boolean;
}

export const AdminHeader: React.FC<AdminHeaderProps> = ({
  title,
  description,
  showStudentPortal = false,
}) => {
  return (
    <header className="min-h-[58px] sm:h-[74px] bg-white/95 backdrop-blur-md border border-slate-200/80 rounded-2xl px-4 sm:px-6 md:px-8 py-3 sm:py-0 flex flex-wrap items-center justify-between gap-3 sticky top-0 z-30 flex-shrink-0 shadow-2xs">
      <div className="min-w-0 max-w-full">
        {title && (
          <h1 className="text-base sm:text-lg md:text-xl font-bold text-slate-900 truncate font-heading tracking-tight">
            {title}
          </h1>
        )}
        {description && (
          <p className="text-xs text-slate-500 truncate hidden sm:block mt-0.5 font-normal">
            {description}
          </p>
        )}
      </div>

      <div className="flex items-center gap-2.5 sm:gap-4 flex-shrink-0">
        <LanguageSelector />
        {showStudentPortal && (
          <Link
            href="/"
            target="_blank"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 sm:px-3.5 sm:py-2 rounded-xl text-xs font-bold text-[#1b497d] bg-[#1b497d]/5 border border-[#1b497d]/20 hover:bg-[#1b497d]/10 hover:border-[#1b497d]/30 transition-all shadow-2xs cursor-pointer"
          >
            <span>Student Portal</span>
            <svg className="w-3.5 h-3.5 stroke-[2.2]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
            </svg>
          </Link>
        )}

        <div className={`flex items-center gap-2 sm:gap-3 ${showStudentPortal ? 'pl-2 sm:pl-3 border-l border-slate-200/80' : ''}`}>
          <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-blue-50 border border-blue-200 text-[#2563eb] font-bold text-xs flex items-center justify-center shadow-2xs flex-shrink-0 font-heading">
            AD
          </div>
          <div className="hidden md:block text-left text-xs">
            <p className="font-bold text-slate-900 leading-none font-heading">Administrator</p>
            <p className="text-[11px] text-slate-500 mt-0.5 font-medium">Super Admin</p>
          </div>
        </div>
      </div>
    </header>
  );
};
