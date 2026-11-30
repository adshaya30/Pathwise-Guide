'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { Menu, X } from 'lucide-react';

interface NavItem {
  name: string;
  href: string;
  icon: (active: boolean) => React.ReactNode;
}

export const AdminSidebar: React.FC = () => {
  const pathname = usePathname();
  const [isMobileOpen, setIsMobileOpen] = useState(false);

  // Close mobile drawer on route change
  useEffect(() => {
    setIsMobileOpen(false);
  }, [pathname]);

  // Close mobile drawer on Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsMobileOpen(false);
    };
    if (isMobileOpen) {
      document.body.style.overflow = 'hidden';
      window.addEventListener('keydown', handleKeyDown);
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => {
      document.body.style.overflow = 'unset';
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isMobileOpen]);

  const navItems: NavItem[] = [
    {
      name: 'Dashboard',
      href: '/admin',
      icon: (active) => (
        <svg className={`w-4.5 h-4.5 ${active ? 'text-[#2563eb]' : 'text-slate-400'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
        </svg>
      ),
    },
    {
      name: 'Documents',
      href: '/admin/documents',
      icon: (active) => (
        <svg className={`w-4.5 h-4.5 ${active ? 'text-[#2563eb]' : 'text-slate-400'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
        </svg>
      ),
    },
    {
      name: 'Review & Verify',
      href: '/admin/extracted-records',
      icon: (active) => (
        <svg className={`w-4.5 h-4.5 ${active ? 'text-[#2563eb]' : 'text-slate-400'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
        </svg>
      ),
    },
    {
      name: 'Arts Basket Subjects',
      href: '/admin/arts-baskets',
      icon: (active) => (
        <svg className={`w-4.5 h-4.5 ${active ? 'text-[#2563eb]' : 'text-slate-400'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
        </svg>
      ),
    },
    {
      name: 'Courses',
      href: '/admin/courses',
      icon: (active) => (
        <svg className={`w-4.5 h-4.5 ${active ? 'text-[#2563eb]' : 'text-slate-400'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
        </svg>
      ),
    },
    {
      name: 'University Courses',
      href: '/admin/uni-codes',
      icon: (active) => (
        <svg className={`w-4.5 h-4.5 ${active ? 'text-[#2563eb]' : 'text-slate-400'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 20l4-16m2 16l4-16M6 9h14M4 15h14" />
        </svg>
      ),
    },
    {
      name: 'Special Provisions',
      href: '/admin/special-provisions',
      icon: (active) => (
        <svg className={`w-4.5 h-4.5 ${active ? 'text-[#2563eb]' : 'text-slate-400'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z" />
        </svg>
      ),
    },
    {
      name: 'Cutoff (Z-Score)',
      href: '/admin/cutoffs',
      icon: (active) => (
        <svg className={`w-4.5 h-4.5 ${active ? 'text-[#2563eb]' : 'text-slate-400'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
        </svg>
      ),
    },
    {
      name: 'O/L Requirements',
      href: '/admin/ol-requirements',
      icon: (active) => (
        <svg className={`w-4.5 h-4.5 ${active ? 'text-[#2563eb]' : 'text-slate-400'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01" />
        </svg>
      ),
    },
    {
      name: 'Streams & Subjects',
      href: '/admin/streams',
      icon: (active) => (
        <svg className={`w-4.5 h-4.5 ${active ? 'text-[#2563eb]' : 'text-slate-400'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" />
        </svg>
      ),
    },
    {
      name: 'Translations',
      href: '/admin/translations',
      icon: (active) => (
        <svg className={`w-4.5 h-4.5 ${active ? 'text-[#2563eb]' : 'text-slate-400'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 5h12M9 3v2m1.048 9.5A18.022 18.022 0 016.412 9m6.088 9h7M11 21l5-10 5 10M12.751 5C11.783 10.77 8.07 15.61 3 18.129" />
        </svg>
      ),
    },
    {
      name: 'AI Advisor',
      href: '/advisor',
      icon: (active) => (
        <svg className={`w-4.5 h-4.5 ${active ? 'text-[#2563eb]' : 'text-slate-400'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
        </svg>
      ),
    },
  ];

  const renderNavLinks = (onItemClick?: () => void) => (
    <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto custom-scrollbar">
      <div className="px-3 mb-2 text-[10px] font-bold tracking-wider text-slate-400 uppercase">
        Administration
      </div>
      {navItems.map((item) => {
        const isActive = pathname === item.href;
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onItemClick}
            className={`group flex items-center px-3 py-2 text-[13.5px] rounded-xl transition-all duration-150 cursor-pointer ${
              isActive
                ? 'bg-blue-50 text-[#2563eb] font-semibold border border-blue-200/80 shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/70 font-medium border border-transparent'
            }`}
          >
            <span className="mr-3 flex-shrink-0">{item.icon(isActive)}</span>
            <span className="truncate">{item.name}</span>
          </Link>
        );
      })}
    </nav>
  );

  const renderBrandHeader = (showCloseButton = false) => (
    <div className="h-[64px] sm:h-[74px] px-5 sm:px-6 flex items-center justify-between border-b border-slate-200/80 gap-3">
      <div className="flex items-center gap-3 min-w-0">
        <div className="relative w-8.5 h-8.5 sm:w-9 sm:h-9 rounded-xl overflow-hidden flex items-center justify-center bg-blue-50 border border-blue-200 shadow-2xs shrink-0">
          <Image
            src="/images/admin-logo.png"
            alt="PathWise Admin"
            width={32}
            height={32}
            className="object-contain"
            onError={(e) => {
              (e.target as HTMLElement).style.display = 'none';
            }}
          />
          <span className="font-extrabold text-[#2563eb] text-xs sm:text-sm font-heading">PW</span>
        </div>
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 sm:gap-2">
            <h1 className="font-extrabold text-sm sm:text-base tracking-tight text-slate-900 font-heading">PathWise</h1>
            <span className="px-1.5 py-0.2 rounded text-[9px] sm:text-[9.5px] font-bold tracking-wider uppercase text-[#2563eb] bg-blue-50 border border-blue-200/60 font-heading">
              Admin
            </span>
          </div>
          <p className="text-[10px] sm:text-[11px] text-slate-500 font-medium truncate">UGC Management Portal</p>
        </div>
      </div>

      {showCloseButton && (
        <button
          type="button"
          onClick={() => setIsMobileOpen(false)}
          className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer"
          aria-label="Close menu"
        >
          <X className="w-5 h-5" />
        </button>
      )}
    </div>
  );

  const renderFooter = () => (
    <div className="p-3.5 sm:p-4 border-t border-slate-200/80">
      <div className="p-2 sm:p-2.5 rounded-xl bg-slate-50 border border-slate-200/80 flex items-center gap-2.5 sm:gap-3">
        <div className="relative flex items-center justify-center">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
          <span className="absolute w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping opacity-75" />
        </div>
        <div className="text-xs min-w-0">
          <p className="font-bold text-slate-900 leading-tight truncate font-heading text-[11px] sm:text-xs">PostgreSQL Live</p>
          <p className="text-[10px] sm:text-[11px] text-slate-500 font-medium truncate">Supabase Connected</p>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Mobile Top Header (Visible only on < lg screens) */}
      <div className="lg:hidden h-14 bg-white/95 backdrop-blur-md border-b border-slate-200/90 flex items-center justify-between px-3.5 sticky top-0 z-40 flex-shrink-0 shadow-2xs select-none">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setIsMobileOpen(true)}
            className="p-2 rounded-xl text-slate-700 hover:text-slate-900 hover:bg-slate-100 transition cursor-pointer"
            aria-label="Open Navigation Menu"
          >
            <Menu className="w-5 h-5" />
          </button>
          <div className="flex items-center gap-2 min-w-0">
            <span className="font-extrabold text-sm text-slate-900 font-heading">PathWise</span>
            <span className="px-1.5 py-0.2 rounded text-[9px] font-bold tracking-wider uppercase text-[#2563eb] bg-blue-50 border border-blue-200/60 font-heading">
              Admin
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 px-2 py-1 rounded-lg bg-emerald-50 border border-emerald-200/60 text-[10px] font-bold text-emerald-700 font-mono">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
            <span>Live</span>
          </div>
        </div>
      </div>

      {/* Mobile Slide-out Drawer & Backdrop Overlay */}
      {isMobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          {/* Backdrop */}
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs transition-opacity animate-in fade-in duration-200"
            onClick={() => setIsMobileOpen(false)}
            aria-hidden="true"
          />

          {/* Drawer content */}
          <div className="relative flex flex-col w-72 max-w-[85vw] bg-white h-full z-10 shadow-2xl animate-in slide-in-from-left duration-200 select-none">
            {renderBrandHeader(true)}
            {renderNavLinks(() => setIsMobileOpen(false))}
            {renderFooter()}
          </div>
        </div>
      )}

      {/* Desktop Persistent Sidebar (>= lg) */}
      <aside className="hidden lg:flex w-64 bg-white border-r border-slate-200/80 flex-col flex-shrink-0 h-screen sticky top-0 z-40 select-none">
        {renderBrandHeader(false)}
        {renderNavLinks()}
        {renderFooter()}
      </aside>
    </>
  );
};
