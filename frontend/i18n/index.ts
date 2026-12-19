'use client';

import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

import en from './locales/en/translation.json';
import ta from './locales/ta/translation.json';
import si from './locales/si/translation.json';

export const SUPPORTED_LANGUAGES = [
  { code: 'en', label: 'English', nativeName: 'English' },
  { code: 'ta', label: 'Tamil', nativeName: 'தமிழ்' },
  { code: 'si', label: 'Sinhala', nativeName: 'සිංහල' },
] as const;

export type SupportedLanguage = (typeof SUPPORTED_LANGUAGES)[number]['code'];

const resources = {
  en: { translation: en },
  ta: { translation: ta },
  si: { translation: si },
};

export function isLanguage(value: unknown): value is SupportedLanguage {
  return SUPPORTED_LANGUAGES.some(lang => lang.code === value);
}

export function storedLanguage(): SupportedLanguage | null {
  if (typeof window !== 'undefined') {
    try {
      const stored = localStorage.getItem('pathwise_language');
      if (isLanguage(stored)) {
        return stored;
      }
    } catch {
      // ignore
    }
  }
  return null;
}

let chosen = false;

export function applyLanguage(code: SupportedLanguage) {
  chosen = true;
  try { localStorage.setItem('pathwise_language', code); } catch { /* Session only */ }
  document.documentElement.lang = code;
  void i18n.changeLanguage(code);
}

export function restoreLanguage(preference?: unknown) {
  if (chosen) return;
  const code = storedLanguage() ?? preference;
  if (isLanguage(code)) applyLanguage(code);
}

if (!i18n.isInitialized) {
  i18n
    .use(initReactI18next)
    .init({
      resources,
      lng: 'en',
      initAsync: false,
      fallbackLng: 'en',
      interpolation: {
        escapeValue: false,
      },
      react: {
        useSuspense: false,
      },
    });
}

export default i18n;
