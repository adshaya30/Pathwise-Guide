'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Globe, ChevronDown, Check } from 'lucide-react';
import { SUPPORTED_LANGUAGES, type SupportedLanguage } from '@/i18n';
import { useQueryClient } from '@tanstack/react-query';

import { useAuth } from '@/context/AuthContext';
import { sessionFetch } from '@/services/authApiService';
import { API_BASE_URL } from '@/lib/apiConfig';

interface LanguageSelectorProps {
  className?: string;
  variant?: 'header' | 'compact' | 'sidebar' | 'globe';
  themeColor?: 'blue' | 'teal' | 'admin';
}

export const LanguageSelector: React.FC<LanguageSelectorProps> = ({
  className = '',
  variant = 'header',
  themeColor = 'blue',
}) => {
  const { i18n } = useTranslation();
  const { isAuthenticated } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const queryClient = useQueryClient();

  const isTeal =
    themeColor === 'teal' ||
    (typeof window !== 'undefined' &&
      (window.location.pathname.startsWith('/before-al') ||
        window.location.pathname === '/' ||
        window.location.pathname.startsWith('/advisor')));

  const themeStyles = themeColor === 'admin' ? {
    iconColor: 'text-[#2563eb]', focusRing: 'focus:ring-blue-500/20 focus:border-blue-600',
    buttonHover: 'hover:border-blue-400', selectedBg: 'bg-blue-50', selectedText: 'text-blue-700',
    checkColor: 'text-blue-700', unselectedHover: 'hover:bg-blue-50 hover:text-blue-700',
  } : {
    iconColor: isTeal ? 'text-[#0D645B]' : 'text-[#1b497d]',
    focusRing: isTeal ? 'focus:ring-[#0D645B]/20 focus:border-[#0D645B]' : 'focus:ring-[#1b497d]/20 focus:border-[#1b497d]',
    buttonHover: isTeal ? 'hover:border-[#0D645B]/40' : 'hover:border-[#1b497d]/40',
    selectedBg: isTeal ? 'bg-[#E6F5F2]' : 'bg-[#e8edf4]',
    selectedText: isTeal ? 'text-[#0D645B]' : 'text-[#1b497d]',
    checkColor: isTeal ? 'text-[#0D645B]' : 'text-[#1b497d]',
    unselectedHover: isTeal ? 'hover:bg-[#E6F5F2]/60 hover:text-[#0D645B]' : 'hover:bg-[#1b497d]/5 hover:text-[#1b497d]',
  };

  const currentLangCode = (i18n.language?.substring(0, 2) || 'en') as SupportedLanguage;
  const currentLang = SUPPORTED_LANGUAGES.find((l) => l.code === currentLangCode) || SUPPORTED_LANGUAGES[0];

  const iconOnly = variant === 'globe';
  const changeLabel = {
    en: 'Change Language',
    ta: 'மொழியை மாற்றவும்',
    si: 'භාෂාව වෙනස් කරන්න',
  }[currentLang.code];

  // Sync user preference on mount from backend if available
  useEffect(() => {
    if (!isAuthenticated) return;
    let isMounted = true;
    async function syncBackendLanguage() {
      try {
        const local = localStorage.getItem('pathwise_language');
        const res = await sessionFetch(`${API_BASE_URL}/user/preference`);
        if (res.ok) {
          const data = await res.json();
          if (data && data.preferredLanguage && isMounted) {
            const pref = data.preferredLanguage;
            if (pref !== i18n.language && !local) {
              i18n.changeLanguage(pref);
              localStorage.setItem('pathwise_language', pref);
            }
          }
        }
      } catch {
        // Fallback to local storage if network is offline
      }
    }
    syncBackendLanguage();
    return () => {
      isMounted = false;
    };
  }, [i18n, isAuthenticated]);

  // Close dropdown on outside click
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    function handleEscape(event: KeyboardEvent) {
      if (event.key === 'Escape' && dropdownRef.current?.contains(document.activeElement)) {
        setIsOpen(false); triggerRef.current?.focus();
      }
    }
    document.addEventListener('keydown', handleEscape);
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

  const handleSelectLanguage = async (code: SupportedLanguage) => {
    triggerRef.current?.focus({ preventScroll: true });
    if (code === currentLangCode) {
      setIsOpen(false);
      return;
    }

    // 1. Immediately switch client translations
    await i18n.changeLanguage(code);

    // 2. Persist in localStorage
    try {
      localStorage.setItem('pathwise_language', code);
    } catch {
      // ignore
    }

    setIsOpen(false);

    // 3. Invalidate React Query caches so language-dependent queries re-fetch
    queryClient.invalidateQueries();

    // 4. Dispatch custom event for non-react-query listeners
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('pathwise_language_changed', { detail: { language: code } }));
    }

    if (!isAuthenticated) return;
    // 5. Asynchronously persist to backend user preference
    try {
      await sessionFetch(`${API_BASE_URL}/user/language`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ preferredLanguage: code }),
      });
    } catch {
      // ignore network errors
    }
  };

  return (
    <div className={`relative inline-block text-left ${iconOnly ? 'pw-language' : ''} ${className}`} ref={dropdownRef}>
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className={`flex items-center gap-2 px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 ${themeStyles.buttonHover} transition-colors shadow-xs focus:outline-none focus:ring-2 ${themeStyles.focusRing}`}
        ref={triggerRef}
        aria-label={iconOnly ? changeLabel : "Select language"}
        aria-expanded={isOpen}
        title={iconOnly ? changeLabel : "Select Language / மொழியைத் தெரிவுசெய்க / භාෂාව තෝරන්න"}
      >
        {iconOnly ? <Globe size={23} aria-hidden="true" /> : (
          <>
            <Globe className={`w-3.5 h-3.5 ${themeStyles.iconColor}`} />
            <span className="font-medium leading-relaxed">{currentLang.nativeName}</span>
            <ChevronDown className={`w-3 h-3 text-slate-400 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
          </>
        )}
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-1.5 w-44 max-w-[calc(100vw-2rem)] origin-top-right rounded-xl bg-white shadow-lg ring-1 ring-black/5 divide-y divide-slate-100 z-50 animate-in fade-in zoom-in-95 duration-100">
          <div className="p-1">
            {SUPPORTED_LANGUAGES.map((lang) => {
              const isSelected = lang.code === currentLangCode;
              return (
                <button
                  key={lang.code}
                  lang={lang.code}
                  aria-pressed={isSelected}
                  type="button"
                  onClick={() => handleSelectLanguage(lang.code)}
                  className={`w-full flex items-center justify-between px-3 py-2 text-xs font-medium rounded-lg transition-colors ${
                    isSelected
                      ? `${themeStyles.selectedBg} ${themeStyles.selectedText} font-semibold`
                      : `text-slate-700 ${themeStyles.unselectedHover}`
                  }`}
                >
                  <span className="leading-relaxed">{lang.nativeName}</span>
                  {isSelected && <Check aria-hidden="true" className={`w-3.5 h-3.5 ${themeStyles.checkColor}`} />}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
